export type ApiResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};

export type SourceReview = {
  id: string;
  author: string;
  rating: number;
  title: string;
  content: string;
  score?: number;
};

export type ChatResponse = {
  success: boolean;
  answer?: string;
  sources?: SourceReview[];
  error?: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceReview[];
  isError?: boolean;
  createdAt: number;
};

export type DataMode = "mock" | "real";

export type IndexStatus = "idle" | "loading" | "done" | "error";
