export const REFUSAL_MESSAGE =
  "I can't give buy, sell or hold advice. I can explain this stock's recent prices, moves and comparisons with other stocks. This is information, not financial advice.";

const ADVICE_PATTERNS: RegExp[] = [
  /\b(should|shall|must)\s+i\b.*\b(buy|sell|hold|short|invest)\b/i,
  /\b(buy|sell|hold|short)\b.*\b(now|today|tomorrow|this week|this month)\b.*\?/i,
  /\b(is it|is this)\s+(a\s+)?good\s+(time|buy|investment|stock)\b/i,
  /\b(would|do)\s+you\s+(recommend|advise|suggest)\b/i,
  /\b(price target|target price|will it (go up|rise|fall|crash))\b/i,
];

/** Pure: true when the question asks for a recommendation or a prediction. */
export function isAdviceRequest(question: string): boolean {
  return ADVICE_PATTERNS.some((pattern) => pattern.test(question));
}
