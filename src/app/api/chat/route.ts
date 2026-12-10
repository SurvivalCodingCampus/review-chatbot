import { NextResponse } from "next/server";
import { generateAnswer } from "@/lib/rag-chain";
import { getDataMode, saveMessage, searchReviews } from "@/lib/repository";
import type { ChatRequest, ChatResponse } from "@/lib/types";

const TOP_K = 5;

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

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json<ChatResponse>(
      { success: false, mode, error: "ANTHROPIC_API_KEY 환경변수가 설정되지 않았습니다." },
      { status: 500 },
    );
  }

  try {
    const sources = await searchReviews(query, TOP_K);
    await saveMessage({ chatId, role: "user", content: query });

    const answer = await generateAnswer(query, sources);
    await saveMessage({ chatId, role: "assistant", content: answer, sources });

    return NextResponse.json<ChatResponse>({ success: true, mode, answer, sources });
  } catch (error) {
    console.error("[api/chat]", error);
    const message = error instanceof Error ? error.message : "답변 생성 중 오류가 발생했습니다.";
    return NextResponse.json<ChatResponse>({ success: false, mode, error: message }, { status: 500 });
  }
}
