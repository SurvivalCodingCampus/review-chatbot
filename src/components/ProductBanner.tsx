import { Headphones, MessageCircle, Star } from "lucide-react";

type Props = {
  name: string;
  category: string;
  reviewCount: number | null;
};

export default function ProductBanner({ name, category, reviewCount }: Props) {
  return (
    <header className="flex items-center gap-4 border-b border-zinc-200 bg-white px-6 py-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Headphones className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-zinc-500">분석 대상 상품 · {category}</p>
        <h2 className="truncate text-lg font-semibold text-zinc-900">{name}</h2>
      </div>
      <div className="ml-auto flex items-center gap-3 text-sm text-zinc-600">
        <span className="inline-flex items-center gap-1">
          <MessageCircle className="h-4 w-4 text-zinc-400" />
          {reviewCount !== null ? `리뷰 ${reviewCount.toLocaleString()}건` : "인덱싱 전"}
        </span>
        <span className="inline-flex items-center gap-1">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          RAG 분석
        </span>
      </div>
    </header>
  );
}
