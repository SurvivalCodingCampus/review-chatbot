import { NextResponse } from "next/server";
import { generateMockAnswer } from "@/lib/mock-answer";
import { generateAnswer, getLlmProvider } from "@/lib/rag-chain";
import { getDataMode, saveMessage, searchReviews } from "@/lib/repository";
import type { ChatRequest, ChatResponse, SourceReview } from "@/lib/types";

const TOP_K = 5;

/**
 * LLM(Kimi 또는 Claude)으로 답변을 생성하고, 키가 없거나 호출이 실패하면 검색된 리뷰 기반 Mock 답변으로 대체한다.
 * API 키가 정상화되면 별도 수정 없이 실제 LLM 답변으로 전환된다.
 */
async function answerWithFallback(query: string, sources: SourceReview[]): Promise<string> {
  if (!getLlmProvider()) {
    console.warn("[api/chat] LLM API 키(MOONSHOT_API_KEY / ANTHROPIC_API_KEY) 미설정 — Mock 답변으로 응답합니다.");
    return generateMockAnswer(query, sources);
  }
  try {
    return await generateAnswer(query, sources);
  } catch (error) {
    console.warn("[api/chat] LLM 호출 실패 — Mock 답변으로 대체합니다.", error);
    return generateMockAnswer(query, sources);
  }
}

export async function POST(request: Request) {
  const mode = getDataMode();

  let body: Partial<ChatRequest>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ChatResponse>(
      { success: false, mode, error: "요청 본문이 올바른 JSON이 아닙니다." },
      { status: 400 },
    );
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query) {
    return NextResponse.json<ChatResponse>(
      { success: false, mode, error: "질문(query)을 입력해 주세요." },
      { status: 400 },
    );
  }
  const chatId = typeof body.chatId === "string" && body.chatId ? body.chatId : "default";

  try {
    const sources = await searchReviews(query, TOP_K);
    await saveMessage({ chatId, role: "user", content: query });

    const answer = await answerWithFallback(query, sources);
    await saveMessage({ chatId, role: "assistant", content: answer, sources });

    return NextResponse.json<ChatResponse>({ success: true, mode, answer, sources });
  } catch (error) {
    console.error("[api/chat]", error);
    const message = error instanceof Error ? error.message : "답변 생성 중 오류가 발생했습니다.";
    return NextResponse.json<ChatResponse>({ success: false, mode, error: message }, { status: 500 });
  }
}
