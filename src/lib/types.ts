export type DataMode = "mock" | "real";

export type ApiResponse<T = unknown> = {
  success: boolean;
  mode?: DataMode;
  data?: T;
  error?: string;
};

/** CSV(`samples/review.csv`) 한 행에 대응하는 리뷰 레코드 */
export type Review = {
  id: string;
  rating: number;
  title: string;
  content: string;
  author: string;
  date: string;
  helpful_votes: number;
  verified_purchase: boolean;
};

/** 답변 근거로 프론트엔드에 전달되는 리뷰 */
export type SourceReview = {
  id: string;
  title: string;
  content: string;
  rating: number;
  author: string;
  date: string;
  score: number;
};

export type ChatRequest = {
  query: string;
  chatId?: string;
};

export type ChatResponse = {
  success: boolean;
  mode?: DataMode;
  answer?: string;
  sources?: SourceReview[];
  error?: string;
};

export type StoredMessage = {
  id: string;
  chatId: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceReview[];
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceReview[];
  isError?: boolean;
  createdAt: number;
};

export type IndexStatus = "idle" | "loading" | "done" | "error";
