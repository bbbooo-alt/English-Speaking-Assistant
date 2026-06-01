/**
 * 语法纠错 Prompt
 * 负责：检查语法错误并给出纠正
 */

export interface CorrectionPromptParams {
  text: string;
}

export function buildCorrectionPrompt(params: CorrectionPromptParams): string {
  const { text } = params;

  return `
你是一位专业的英语语法老师。请检查以下句子是否有语法错误。

句子："${text}"

规则：
1. 只检查明显的语法错误（时态、主谓一致、冠词、介词等）
2. 忽略口语化表达和小错误
3. 如果句子正确，返回 "CORRECT"
4. 如果有错误，返回格式：
   ORIGINAL: [原句]
   CORRECTED: [纠正后的句子]
   REASON: [简要说明错误原因，中文]

注意：
- 简短回答（如 "Japan"）视为正确
- 口语化省略（如省略主语）视为正确
- 只返回指定格式，不要其他内容
`;
}

/**
 * 解析语法检查结果
 */
export function parseCorrectionResult(
  result: string
): { original: string; corrected: string; reason: string } | null {
  const cleaned = result.trim();

  // 如果没有错误或返回 CORRECT
  if (
    cleaned === "CORRECT" ||
    cleaned.includes("没有错误") ||
    cleaned.includes("正确")
  ) {
    return null;
  }

  // 解析错误
  const originalMatch = cleaned.match(/ORIGINAL:\s*(.+)/i);
  const correctedMatch = cleaned.match(/CORRECTED:\s*(.+)/i);
  const reasonMatch = cleaned.match(/REASON:\s*(.+)/i);

  if (originalMatch && correctedMatch) {
    return {
      original: originalMatch[1].trim().replace(/["']/g, ""),
      corrected: correctedMatch[1].trim().replace(/["']/g, ""),
      reason: reasonMatch ? reasonMatch[1].trim() : "语法错误",
    };
  }

  // 无法解析，视为无错误
  return null;
}
