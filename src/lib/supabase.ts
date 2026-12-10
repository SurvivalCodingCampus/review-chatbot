import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Review, SourceReview, StoredMessage } from "./types";

let client: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase 환경변수(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY 또는 NEXT_PUBLIC_SUPABASE_ANON_KEY)가 설정되지 않았습니다.",
    );
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

/** `reviews` 테이블에 id 기준 upsert */
export async function upsertReviewRows(reviews: Review[]): Promise<number> {
  const { error } = await getSupabase().from("reviews").upsert(reviews, { onConflict: "id" });
  if (error) throw new Error(`Supabase reviews upsert 실패: ${error.message}`);
  return reviews.length;
}

/** 검색 결과에 없는 리뷰 작성일(date)을 `reviews` 테이블에서 보강한다. 실패해도 검색 결과는 그대로 반환. */
export async function attachReviewDates(sources: SourceReview[]): Promise<SourceReview[]> {
  if (sources.length === 0) return sources;
  const { data, error } = await getSupabase()
    .from("reviews")
    .select("id, date")
    .in("id", sources.map((s) => s.id));
  if (error) {
    console.warn("[supabase] 리뷰 작성일 조회 실패:", error.message);
    return sources;
  }
  const dates = new Map((data ?? []).map((row) => [row.id as string, String(row.date ?? "")]));
  return sources.map((s) => ({ ...s, date: dates.get(s.id) ?? s.date }));
}

type MessageRow = {
  id: string | number;
  chat_id: string;
  role: "user" | "assistant";
  content: string;
  sources: SourceReview[] | null;
  created_at: string;
};

const toStoredMessage = (row: MessageRow): StoredMessage => ({
  id: String(row.id),
  chatId: row.chat_id,
  role: row.role,
  content: row.content,
  sources: row.sources ?? undefined,
  createdAt: row.created_at,
});

export async function insertMessage(
  message: Omit<StoredMessage, "id" | "createdAt">,
): Promise<StoredMessage> {
  const { data, error } = await getSupabase()
    .from("messages")
    .insert({
      chat_id: message.chatId,
      role: message.role,
      content: message.content,
      sources: message.sources ?? null,
    })
    .select()
    .single<MessageRow>();
  if (error) throw new Error(`Supabase messages 저장 실패: ${error.message}`);
  return toStoredMessage(data);
}

export async function selectMessages(chatId?: string): Promise<StoredMessage[]> {
  let query = getSupabase().from("messages").select("*").order("created_at", { ascending: true });
  if (chatId) query = query.eq("chat_id", chatId);
  const { data, error } = await query.returns<MessageRow[]>();
  if (error) throw new Error(`Supabase messages 조회 실패: ${error.message}`);
  return (data ?? []).map(toStoredMessage);
}
