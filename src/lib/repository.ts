
import {
  getMockMessages,
  indexMockReviews,
  saveMockMessage,
  searchMockReviews,
} from "./review-store";
import type { DataMode, SourceReview, StoredMessage } from "./types";

/**
 * 데이터 접근 단일 진입점.
 * API 라우트는 이 파일의 함수만 호출하고, Mock/Real 구현 분기는 여기서만 처리한다.
 * 4단계(USE_MOCK=false)에서는 아래 real 분기에 Pinecone(upsertRecords/searchRecords) + Supabase 구현을 연결한다.
 */
export function getDataMode(): DataMode {
  return process.env.USE_MOCK === "false" ? "real" : "mock";
}

class NotImplementedError extends Error {
  constructor(feature: string) {
    super(`실데이터 모드의 ${feature} 기능은 아직 구현되지 않았습니다. (USE_MOCK=true로 실행해 주세요)`);
  }
}

export async function indexReviews(): Promise<number> {
  if (getDataMode() === "mock") return indexMockReviews();
  throw new NotImplementedError("리뷰 인덱싱");
}

export async function searchReviews(query: string, topK = 5): Promise<SourceReview[]> {
  if (getDataMode() === "mock") return searchMockReviews(query, topK);
  throw new NotImplementedError("리뷰 검색");
}

export async function saveMessage(
  message: Omit<StoredMessage, "id" | "createdAt">,
): Promise<StoredMessage> {
  if (getDataMode() === "mock") return saveMockMessage(message);
  throw new NotImplementedError("대화 저장");
}

export async function getMessages(chatId?: string): Promise<StoredMessage[]> {
  if (getDataMode() === "mock") return getMockMessages(chatId);
  throw new NotImplementedError("대화 조회");
}
