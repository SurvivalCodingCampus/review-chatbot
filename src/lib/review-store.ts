
import { readFile } from "node:fs/promises";
import path from "node:path";
import Papa from "papaparse";
import type { Review, SourceReview, StoredMessage } from "./types";

const CSV_PATH = path.join(process.cwd(), "samples", "review.csv");

const MIN_SCORE = 0.65;
const MAX_SCORE = 0.98;

const COLUMNS = [
  "id", "rating", "title", "content", "author", "date", "helpful_votes", "verified_purchase",
] as const;
const CONTENT_INDEX = COLUMNS.indexOf("content");
const TRAILING_COLUMNS = COLUMNS.length - CONTENT_INDEX - 1;

/**
 * 따옴표 없이 쉼표가 포함된 content(예: "환승역(신도림, 강남)")로 필드 수가 넘치는 행을 복구한다.
 * content 앞뒤 컬럼 수는 고정이므로, 남는 필드는 모두 content로 다시 합친다.
 */
function repairRow(fields: string[]): string[] {
  if (fields.length <= COLUMNS.length) return fields;
  const contentEnd = fields.length - TRAILING_COLUMNS;
  return [
    ...fields.slice(0, CONTENT_INDEX),
    fields.slice(CONTENT_INDEX, contentEnd).join(","),
    ...fields.slice(contentEnd),
  ];
}

type MockState = {
  reviews: Review[] | null;
  messages: StoredMessage[];
};

// dev 서버 HMR 시 모듈이 재평가되어도 인메모리 데이터가 유지되도록 globalThis에 보관한다.
const globalForStore = globalThis as typeof globalThis & { __mockReviewStore?: MockState };
const state: MockState = (globalForStore.__mockReviewStore ??= { reviews: null, messages: [] });

export async function loadReviewsFromCsv(): Promise<Review[]> {
  const csv = await readFile(CSV_PATH, "utf-8");
  const { data, errors } = Papa.parse<string[]>(csv.replace(/^\uFEFF/, ""), { skipEmptyLines: true });
  if (errors.length > 0) {
    throw new Error(`CSV 파싱 오류: ${errors[0].message} (row ${errors[0].row})`);
  }

  const [header, ...rows] = data;
  if (header?.join(",") !== COLUMNS.join(",")) {
    throw new Error(`CSV 헤더가 예상과 다릅니다: ${header?.join(",")}`);
  }

  return rows.map((raw, i) => {
    const fields = repairRow(raw);
    if (fields.length !== COLUMNS.length) {
      throw new Error(`CSV ${i + 2}번째 줄의 필드 수가 올바르지 않습니다. (${fields.length}개)`);
    }
    const row = Object.fromEntries(COLUMNS.map((c, j) => [c, fields[j].trim()])) as Record<
      (typeof COLUMNS)[number],
      string
    >;
    return {
      id: row.id,
      rating: Number(row.rating),
      title: row.title,
      content: row.content,
      author: row.author,
      date: row.date,
      helpful_votes: Number(row.helpful_votes) || 0,
      verified_purchase: row.verified_purchase === "true",
    };
  });
}

async function getReviews(): Promise<Review[]> {
  if (!state.reviews) state.reviews = await loadReviewsFromCsv();
  return state.reviews;
}

/** CSV를 (재)로드해 메모리에 적재하고 적재 건수를 반환한다. */
export async function indexMockReviews(): Promise<number> {
  state.reviews = await loadReviewsFromCsv();
  return state.reviews.length;
}

// ── 토큰화 ───────────────────────────────────────────────

// 길이가 긴 조사부터 먼저 제거되도록 정렬
const PARTICLES = [
  "에서는", "으로는", "이라는", "에게서", "한테서",
  "에서", "으로", "에게", "한테", "까지", "부터", "보다", "처럼", "이랑", "라는", "이나", "에는", "와는", "과는",
  "은", "는", "이", "가", "을", "를", "에", "의", "도", "로", "와", "과", "만", "랑", "나", "요",
].sort((a, b) => b.length - a.length);

const STOPWORDS = new Set([
  "리뷰", "후기", "어때", "어떤", "어떻게", "있어", "있나", "있는", "없어", "해줘", "알려줘", "요약해줘", "정리해줘",
  "관련", "대한", "대해", "대해서", "정도", "편이야", "편인가", "사람", "사람들", "평가", "의견", "얘기", "그리고", "많이",
]);

export function tokenize(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

  const keywords = new Set<string>();
  for (const word of words) {
    let stem = word;
    for (const p of PARTICLES) {
      if (stem.length - p.length >= 2 && stem.endsWith(p)) {
        stem = stem.slice(0, -p.length);
        break;
      }
    }
    if (stem.length >= 2 && !STOPWORDS.has(stem) && !STOPWORDS.has(word)) keywords.add(stem);
  }
  return [...keywords];
}

// ── 검색 ─────────────────────────────────────────────────

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let idx = haystack.indexOf(needle);
  while (idx !== -1) {
    count++;
    idx = haystack.indexOf(needle, idx + needle.length);
  }
  return count;
}

// "노이즈캔슬링" ↔ "노이즈 캔슬링"처럼 띄어쓰기 차이를 흡수하기 위해 공백을 제거하고 비교
const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, "");

function toSource(review: Review, score: number): SourceReview {
  return {
    id: review.id,
    title: review.title,
    content: review.content,
    rating: review.rating,
    author: review.author,
    date: review.date,
    score: Math.round(score * 100) / 100,
  };
}

/** 0 ~ max 범위의 raw 점수를 MIN_SCORE ~ MAX_SCORE로 정규화 */
function scale(raw: number, max: number): number {
  if (max <= 0) return MIN_SCORE;
  return MIN_SCORE + (MAX_SCORE - MIN_SCORE) * (raw / max);
}

/**
 * 키워드 매칭 횟수(제목 가중치 2, 본문 1)와 helpful_votes를 조합해 상위 topK 리뷰를 반환한다.
 * 매칭되는 키워드가 없으면 helpful_votes 상위 topK 리뷰를 반환한다.
 */
export async function searchMockReviews(query: string, topK = 5): Promise<SourceReview[]> {
  const reviews = await getReviews();
  const keywords = tokenize(query).map(normalize);

  const scored = reviews
    .map((review) => {
      const title = normalize(review.title);
      const content = normalize(review.content);
      const matches = keywords.reduce(
        (sum, kw) => sum + countOccurrences(title, kw) * 2 + countOccurrences(content, kw),
        0,
      );
      // 매칭 점수가 주, helpful_votes는 동점 해소 및 신뢰도 보정용 가산점
      const raw = matches > 0 ? matches + Math.log1p(review.helpful_votes) * 0.5 : 0;
      return { review, raw };
    })
    .filter((s) => s.raw > 0)
    .sort((a, b) => b.raw - a.raw || b.review.helpful_votes - a.review.helpful_votes)
    .slice(0, topK);

  if (scored.length === 0) {
    const top = [...reviews].sort((a, b) => b.helpful_votes - a.helpful_votes).slice(0, topK);
    const maxVotes = top[0]?.helpful_votes ?? 0;
    return top.map((r) => toSource(r, scale(r.helpful_votes, maxVotes)));
  }

  const maxRaw = scored[0].raw;
  return scored.map(({ review, raw }) => toSource(review, scale(raw, maxRaw)));
}

// ── 대화 기록 ────────────────────────────────────────────

export async function saveMockMessage(
  message: Omit<StoredMessage, "id" | "createdAt">,
): Promise<StoredMessage> {
  const stored: StoredMessage = {
    ...message,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  state.messages.push(stored);
  return stored;
}

export async function getMockMessages(chatId?: string): Promise<StoredMessage[]> {
  return chatId ? state.messages.filter((m) => m.chatId === chatId) : [...state.messages];
}
