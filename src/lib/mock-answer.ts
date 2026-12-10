import type { SourceReview } from "./types";

const quote = (r: SourceReview) => `- "${r.title}" — ${r.content} (작성자: ${r.author}, ★${r.rating})`;

/**
 * LLM 없이 검색된 리뷰만으로 장점/단점을 정리한 템플릿 답변을 만든다.
 * Claude 호출이 불가능할 때(키 미설정·인증 실패 등) 대체 응답으로 사용한다.
 */
export function generateMockAnswer(query: string, reviews: SourceReview[]): string {
  if (reviews.length === 0) {
    return `"${query}"와(과) 관련된 리뷰를 찾지 못했습니다. 다른 표현으로 질문해 주세요.`;
  }

  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  const positives = reviews.filter((r) => r.rating >= 4);
  const negatives = reviews.filter((r) => r.rating <= 2);
  const neutrals = reviews.filter((r) => r.rating === 3);

  const tone =
    positives.length > negatives.length
      ? "전반적으로 긍정적인 평가가 우세합니다"
      : negatives.length > positives.length
        ? "아쉽다는 평가가 더 많은 편입니다"
        : "긍정과 부정 의견이 엇갈립니다";

  const lines = [
    `"${query}"에 대해 관련도가 높은 리뷰 ${reviews.length}건을 살펴봤습니다. 평균 별점은 ★${avg.toFixed(1)}로, ${tone}.`,
  ];
  if (positives.length > 0) lines.push("", `👍 장점 (${positives.length}건)`, ...positives.map(quote));
  if (negatives.length > 0) lines.push("", `👎 단점 (${negatives.length}건)`, ...negatives.map(quote));
  if (neutrals.length > 0) lines.push("", `➖ 보통 (${neutrals.length}건)`, ...neutrals.map(quote));
  lines.push("", "※ AI 모델 대신 검색된 리뷰를 그대로 정리한 Mock 답변입니다.");

  return lines.join("\n");
}
