import { NextResponse } from "next/server";
import { getDataMode, indexReviews } from "@/lib/repository";

export async function POST() {
  const mode = getDataMode();
  try {
    const indexed = await indexReviews();
    return NextResponse.json({ success: true, mode, data: { indexed } });
  } catch (error) {
    console.error("[api/index-data]", error);
    const message = error instanceof Error ? error.message : "인덱싱 중 오류가 발생했습니다.";
    return NextResponse.json({ success: false, mode, error: message }, { status: 500 });
  }
}
