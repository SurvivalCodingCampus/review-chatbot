"use client";

import { useState } from "react";
import { Calendar, ChevronDown, FileText, Star, User } from "lucide-react";
import type { SourceReview } from "@/lib/types";

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center" aria-label={`별점 ${rating}점`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-zinc-300"}`}
        />
      ))}
    </span>
  );
}

function ReviewCard({ review }: { review: SourceReview }) {
  const [open, setOpen] = useState(false);

  return (
    <li className="rounded-lg border border-zinc-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
      >
        <Stars rating={review.rating} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-800">{review.title}</span>
        {Number.isFinite(review.score) && (
          <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
            유사도 {(review.score * 100).toFixed(0)}%
          </span>
        )}
        <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-zinc-100 px-3 py-2.5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">{review.content}</p>
          <p className="mt-2 flex items-center gap-3 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <User className="h-3 w-3" />
              {review.author}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {review.date}
            </span>
          </p>
        </div>
      )}
    </li>
  );
}

export default function SourceReviews({ sources }: { sources: SourceReview[] }) {
  const [open, setOpen] = useState(false);
  if (sources.length === 0) return null;

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-200"
      >
        <FileText className="h-3.5 w-3.5" />
        참고 리뷰 {sources.length}건
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-2 space-y-1.5">
          {sources.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </ul>
      )}
    </div>
  );
}
