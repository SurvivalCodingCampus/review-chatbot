"use client";

import { useRef, useState } from "react";
import { askQuestion, indexSampleData } from "@/lib/api";
import type { ChatMessage, DataMode, IndexStatus } from "@/lib/types";
import ChatInput from "./ChatInput";
import MessageList from "./MessageList";
import ProductBanner from "./ProductBanner";
import Sidebar from "./Sidebar";

const HISTORY_LIMIT = 20;

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function Dashboard({ mode }: { mode: DataMode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [indexStatus, setIndexStatus] = useState<IndexStatus>("idle");
  const [indexedCount, setIndexedCount] = useState<number | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const chatIdRef = useRef<string | null>(null);

  // 최근 질문: 최신순, 중복 제거
  const history = Array.from(
    new Set(messages.filter((m) => m.role === "user").map((m) => m.content).reverse()),
  ).slice(0, HISTORY_LIMIT);

  const handleIndex = async () => {
    setIndexStatus("loading");
    setIndexError(null);
    const res = await indexSampleData();
    if (res.success) {
      setIndexStatus("done");
      setIndexedCount(res.data?.indexed ?? null);
    } else {
      setIndexStatus("error");
      setIndexError(res.error ?? "인덱싱에 실패했습니다.");
    }
  };

  const handleSend = async (question: string) => {
    if (isLoading) return;
    setMessages((prev) => [
      ...prev,
      { id: createId(), role: "user", content: question, createdAt: Date.now() },
    ]);
    setIsLoading(true);

    chatIdRef.current ??= createId();
    const res = await askQuestion({ query: question, chatId: chatIdRef.current });
    setMessages((prev) => [
      ...prev,
      res.success
        ? {
            id: createId(),
            role: "assistant",
            content: res.answer ?? "",
            sources: res.sources ?? [],
            createdAt: Date.now(),
          }
        : {
            id: createId(),
            role: "assistant",
            content: res.error ?? "답변을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.",
            isError: true,
            createdAt: Date.now(),
          },
    ]);
    setIsLoading(false);
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-zinc-100/60">
      <Sidebar
        mode={mode}
        indexStatus={indexStatus}
        indexedCount={indexedCount}
        indexError={indexError}
        onIndex={handleIndex}
        history={history}
        onSelectHistory={handleSend}
        disabled={isLoading}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        <ProductBanner name="노이즈캔슬링 무선 이어폰 PRO" category="오디오 · 무선 이어폰" reviewCount={indexedCount} />
        <MessageList messages={messages} isLoading={isLoading} onSuggestion={handleSend} />
        <ChatInput onSend={handleSend} disabled={isLoading} />
      </main>
    </div>
  );
}
