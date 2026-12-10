"use client";

import {
  CheckCircle2,
  Database,
  FlaskConical,
  History,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { DataMode, IndexStatus } from "@/lib/types";

type Props = {
  mode: DataMode;
  indexStatus: IndexStatus;
  indexedCount: number | null;
  indexError: string | null;
  onIndex: () => void;
  history: string[];
  onSelectHistory: (question: string) => void;
  disabled: boolean;
};

export default function Sidebar({
  mode,
  indexStatus,
  indexedCount,
  indexError,
  onIndex,
  history,
  onSelectHistory,
  disabled,
}: Props) {
  const isMock = mode === "mock";

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50">
      {/* 타이틀 & 모드 배지 */}
      <div className="border-b border-zinc-200 px-5 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="text-base font-bold text-zinc-900">쇼핑 리뷰 AI 분석기</h1>
        </div>
        <span
          className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
            isMock
              ? "bg-amber-100 text-amber-800 ring-1 ring-amber-200"
              : "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200"
          }`}
        >
          {isMock ? <FlaskConical className="h-3.5 w-3.5" /> : <Database className="h-3.5 w-3.5" />}
          {isMock ? "Mock 모드" : "실데이터 모드"}
        </span>
      </div>

      {/* 인덱싱 */}
      <div className="border-b border-zinc-200 px-5 py-4">
        <button
          type="button"
          onClick={onIndex}
          disabled={indexStatus === "loading"}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {indexStatus === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : indexStatus === "done" ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <Database className="h-4 w-4" />
          )}
          {indexStatus === "loading"
            ? "인덱싱 중..."
            : indexStatus === "done"
              ? "다시 인덱싱"
              : "샘플 데이터 인덱싱"}
        </button>
        {indexStatus === "done" && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            인덱싱 완료{indexedCount !== null ? ` · 리뷰 ${indexedCount.toLocaleString()}건` : ""}
          </p>
        )}
        {indexStatus === "error" && (
          <p className="mt-2 flex items-start gap-1.5 text-xs text-red-600">
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {indexError ?? "인덱싱에 실패했습니다."}
          </p>
        )}
      </div>

      {/* 히스토리 */}
      <div className="flex min-h-0 flex-1 flex-col px-3 py-4">
        <h2 className="mb-2 flex items-center gap-1.5 px-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          <History className="h-3.5 w-3.5" />
          최근 분석 질문
        </h2>
        {history.length === 0 ? (
          <p className="px-2 text-xs text-zinc-400">아직 질문 기록이 없습니다.</p>
        ) : (
          <ul className="flex-1 space-y-0.5 overflow-y-auto">
            {history.map((q, i) => (
              <li key={`${i}-${q}`}>
                <button
                  type="button"
                  onClick={() => onSelectHistory(q)}
                  disabled={disabled}
                  title={q}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-zinc-700 transition hover:bg-zinc-200/70 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MessageSquareText className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span className="truncate">{q}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
