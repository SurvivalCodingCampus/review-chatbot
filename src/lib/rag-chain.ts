
import { ChatAnthropic } from "@langchain/anthropic";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI } from "@langchain/openai";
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

const MAX_TOKENS = 2048;

/** 사용할 LLM 제공자. MOONSHOT_API_KEY가 있으면 Kimi, 없으면 Anthropic Claude */
export function getLlmProvider(): "kimi" | "anthropic" | null {
  if (process.env.MOONSHOT_API_KEY) return "kimi";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

function createChatModel(): BaseChatModel {
  if (getLlmProvider() === "kimi") {
    // kimi-k2.6은 Moonshot의 OpenAI 호환 엔드포인트에서만 제공된다 (Anthropic 호환 엔드포인트는 K3 계열 전용).
    return new ChatOpenAI({
      model: process.env.KIMI_MODEL ?? "kimi-k2.6",
      apiKey: process.env.MOONSHOT_API_KEY,
      configuration: { baseURL: process.env.MOONSHOT_BASE_URL ?? "https://api.moonshot.ai/v1" },
      maxTokens: MAX_TOKENS,
    });
  }
  return new ChatAnthropic({
    model: "claude-haiku-4-5",
    apiKey: process.env.ANTHROPIC_API_KEY,
    maxTokens: MAX_TOKENS,
  });
}

function createRagChain() {
  return prompt.pipe(createChatModel()).pipe(new StringOutputParser());
}

let chain: ReturnType<typeof createRagChain> | null = null;

export async function generateAnswer(question: string, reviews: SourceReview[]): Promise<string> {
  chain ??= createRagChain();
  return chain.invoke({ question, context: buildContext(reviews) });
}
