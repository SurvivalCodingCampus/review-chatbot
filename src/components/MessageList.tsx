"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, Bot, Lightbulb, Loader2, UserRound } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import SourceReviews from "./SourceReviews";

const SUGGESTIONS = [
  "노이즈캔슬링 성능에 대한 평가는 어때?",
  "배터리 지속 시간 관련 불만이 있어?",
  "착용감이 불편하다는 리뷰를 요약해줘",
  "가격 대비 만족도는 어떤 편이야?",
];

type Props = {
  messages: ChatMessage[];
  isLoading: boolean;
  onSuggestion: (question: string) => void;
};

export default function MessageList({ messages, isLoading, onSuggestion }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <Bot className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-zinc-900">리뷰에 대해 무엇이든 물어보세요</h3>
        <p className="mt-1 text-sm text-zinc-500">실제 구매 리뷰를 근거로 AI가 분석해 드립니다.</p>
        <div className="mt-6 grid w-full max-w-xl gap-2 sm:grid-cols-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSuggestion(s)}
              className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left text-sm text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50/50"
            >
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 px-6 py-6">
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end gap-3">
              <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-2.5 text-sm leading-relaxed text-white">
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-zinc-600">
                <UserRound className="h-4 w-4" />
              </div>
            </div>
          ) : (
            <div key={m.id} className="flex gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  m.isError ? "bg-red-100 text-red-600" : "bg-indigo-100 text-indigo-600"
                }`}
              >
                {m.isError ? <AlertCircle className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>
              <div className="min-w-0 max-w-[85%] flex-1">
                <div
                  className={`rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm leading-relaxed ${
                    m.isError
                      ? "border border-red-200 bg-red-50 text-red-700"
                      : "border border-zinc-200 bg-white text-zinc-800"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
                {m.sources && <SourceReviews sources={m.sources} />}
              </div>
            </div>
          ),
        )}
        {isLoading && (
          <div className="flex gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
              <Bot className="h-4 w-4" />
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              리뷰를 분석하는 중...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
