import { attachReviewDates, insertMessage, selectMessages, upsertReviewRows } from "./supabase";
import { searchReviewRecords, upsertReviewRecords } from "./pinecone";
import {
  getMockMessages,
  indexMockReviews,
  loadReviewsFromCsv,
  saveMockMessage,
  searchMockReviews,
} from "./review-store";
import type { DataMode, SourceReview, StoredMessage } from "./types";

/**
 * 데이터 접근 단일 진입점.
 * API 라우트는 이 파일의 함수만 호출하고, Mock/Real 구현 분기는 여기서만 처리한다.
 * - mock: samples/review.csv + 서버 인메모리 저장소
 * - real: Pinecone 통합 임베딩 인덱스(벡터 검색) + Supabase PostgreSQL(reviews, messages)
 */
export function getDataMode(): DataMode {
  return process.env.USE_MOCK === "false" ? "real" : "mock";
}

export async function indexReviews(): Promise<number> {
  if (getDataMode() === "mock") return indexMockReviews();

  const reviews = await loadReviewsFromCsv();
  await upsertReviewRows(reviews);
  return upsertReviewRecords(reviews);
}

export async function searchReviews(query: string, topK = 5): Promise<SourceReview[]> {
  if (getDataMode() === "mock") return searchMockReviews(query, topK);

  const hits = await searchReviewRecords(query, topK);
  return attachReviewDates(hits);
}

export async function saveMessage(
  message: Omit<StoredMessage, "id" | "createdAt">,
): Promise<StoredMessage> {
  if (getDataMode() === "mock") return saveMockMessage(message);
  return insertMessage(message);
}

export async function getMessages(chatId?: string): Promise<StoredMessage[]> {
  if (getDataMode() === "mock") return getMockMessages(chatId);
  return selectMessages(chatId);
}
