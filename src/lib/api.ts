import type { ApiResponse, ChatRequest, ChatResponse } from "./types";

export async function indexSampleData(): Promise<ApiResponse<{ indexed: number }>> {
  try {
    const res = await fetch("/api/index-data", { method: "POST" });
    return (await res.json()) as ApiResponse<{ indexed: number }>;
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "인덱싱 요청에 실패했습니다." };
  }
}

export async function askQuestion(payload: ChatRequest): Promise<ChatResponse> {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as ChatResponse;
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "답변 요청에 실패했습니다." };
  }
}
