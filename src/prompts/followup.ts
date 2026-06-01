/**
 * 追问生成 Prompt
 * 负责：根据用户回答生成追问
 */

export interface FollowUpPromptParams {
  topic: string;
  currentQuestion: string;
  studentAnswer: string;
  level: string;
}

export function buildFollowUpPrompt(params: FollowUpPromptParams): string {
  const { topic, currentQuestion, studentAnswer, level } = params;

  return `
你是一位专业的英语口语老师。请根据学生的回答生成一个自然的追问。

主题：${topic}
当前问题：${currentQuestion}
学生回答：${studentAnswer}
难度级别：${level}

追问规则：
1. 追问要简短，最多15个单词
2. 追问要自然，像真实对话
3. 追问要基于学生的回答内容
4. 追问要引导学生说出更多细节
5. 只返回追问内容，不要有任何其他文字

示例：
- "Why do you want to go there?"
- "What kind of food do you like?"
- "Who would you go with?"

请生成追问：
`;
}

/**
 * 判断是否应该生成追问
 */
export function shouldGenerateFollowUp(
  answer: string,
  currentFollowUpCount: number,
  maxFollowUps: number = 1
): boolean {
  // 回答太短不追问
  const wordCount = answer.trim().split(/\s+/).filter((w) => w.length > 0).length;
  if (wordCount < 4) return false;

  // 已达到最大追问次数
  if (currentFollowUpCount >= maxFollowUps) return false;

  return true;
}
