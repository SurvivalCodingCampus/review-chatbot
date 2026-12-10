
import { ChatAnthropic } from "@langchain/anthropic";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import type { SourceReview } from "./types";

const SYSTEM_PROMPT = `당신은 전자제품 쇼핑몰의 전문 리뷰 분석가입니다.
아래 제공된 [실제 구매 고객 리뷰 데이터]만을 바탕으로 사용자의 질문에 친절하고 솔직하게 답변하세요.
리뷰에 없는 사실을 추측하여 지어내지 마세요.
장점과 단점이 모두 존재한다면 균형 있게 설명하고, 관련 리뷰 작성자의 의견을 인용하세요.

[실제 구매 고객 리뷰 데이터]
{context}`;

const prompt = ChatPromptTemplate.fromMessages([
  ["system", SYSTEM_PROMPT],
  ["human", "{question}"],
]);

export function buildContext(reviews: SourceReview[]): string {
  return reviews
    .map((r, i) => `[리뷰 ${i + 1}] ★${r.rating} ${r.title} — ${r.content} (작성자: ${r.author})`)
    .join("\n");
}

function createRagChain() {
  const model = new ChatAnthropic({
    model: "claude-haiku-4-5",
    apiKey: process.env.ANTHROPIC_API_KEY,
    maxTokens: 2048,
  });
  return prompt.pipe(model).pipe(new StringOutputParser());
}

let chain: ReturnType<typeof createRagChain> | null = null;

export async function generateAnswer(question: string, reviews: SourceReview[]): Promise<string> {
  chain ??= createRagChain();
  return chain.invoke({ question, context: buildContext(reviews) });
}
