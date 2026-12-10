import { Pinecone } from "@pinecone-database/pinecone";
import type { Review, SourceReview } from "./types";

const NAMESPACE = "reviews";
/** upsertRecords 1회 요청당 최대 레코드 수 (통합 임베딩 인덱스 제한) */
const UPSERT_BATCH_SIZE = 96;

type ReviewRecordFields = {
  text: string;
  rating: number;
  author: string;
  title: string;
  content: string;
};

let client: Pinecone | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} 환경변수가 설정되지 않았습니다.`);
  return value;
}

/** `review-chatbot` 통합 임베딩 인덱스(llama-text-embed-v2)의 `reviews` 네임스페이스 */
function getReviewNamespace() {
  client ??= new Pinecone({ apiKey: requireEnv("PINECONE_API_KEY") });
  return client.index({
    name: requireEnv("PINECONE_INDEX_NAME"),
    host: process.env.PINECONE_HOST,
    namespace: NAMESPACE,
  });
}

/** 리뷰를 `{ _id, text, rating, author, title, content }` 레코드로 변환해 96개 단위로 순차 적재한다. */
export async function upsertReviewRecords(reviews: Review[]): Promise<number> {
  const ns = getReviewNamespace();
  const records = reviews.map((r) => ({
    _id: r.id,
    text: `${r.title} ${r.content}`,
    rating: Number(r.rating),
    author: r.author,
    title: r.title,
    content: r.content,
  }));

  for (let i = 0; i < records.length; i += UPSERT_BATCH_SIZE) {
    await ns.upsertRecords({ records: records.slice(i, i + UPSERT_BATCH_SIZE) });
  }
  return records.length;
}

/** Pinecone 서버 측 임베딩으로 질문과 유사한 리뷰 topK건을 검색한다. (date는 호출 측에서 보강) */
export async function searchReviewRecords(query: string, topK = 5): Promise<SourceReview[]> {
  const ns = getReviewNamespace();
  const res = await ns.searchRecords({
    query: { topK, inputs: { text: query } },
    fields: ["title", "content", "rating", "author"],
  });

  return res.result.hits.map((hit) => {
    const fields = hit.fields as Partial<ReviewRecordFields>;
    return {
      id: hit._id,
      title: fields.title ?? "",
      content: fields.content ?? "",
      rating: Number(fields.rating ?? 0),
      author: fields.author ?? "",
      date: "",
      score: Math.round(hit._score * 100) / 100,
    };
  });
}
