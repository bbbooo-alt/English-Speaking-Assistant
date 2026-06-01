/**
 * 大纲生成 Prompt
 * 负责：生成口语练习问题大纲
 */

export interface OutlinePromptParams {
  topic: string;
  level: string;
  mode: string;
}

const levelDescriptions: Record<string, string> = {
  Beginner: "初学者水平，使用简单词汇和基础句型",
  Intermediate: "中级水平，使用日常词汇和常见表达",
  Advanced: "高级水平，可以使用较复杂的词汇和句式",
};

const modeDescriptions: Record<string, string> = {
  daily: "日常对话模式，轻松自然的日常交流",
  interview: "面试模式，正式场合的英语表达",
  test: "口语测试模式，类似雅思口语考试",
  free: "自由聊天模式，自由发挥",
};

export function buildOutlinePrompt(params: OutlinePromptParams): string {
  const { topic, level, mode } = params;

  return `
请生成5个关于"${topic}"主题的英语口语问题。

难度级别：${level}（${levelDescriptions[level] || levelDescriptions["Intermediate"]}）
学习模式：${mode}（${modeDescriptions[mode] || modeDescriptions["daily"]}）

要求：
- 使用自然的英语口语表达
- 问题要容易回答，适合口语练习
- 按照逻辑顺序排列，从简单到复杂
- 问题长度适中，不要太长
- 只返回JSON数组，不要有任何其他内容

示例格式：
[
  "问题1",
  "问题2",
  "问题3",
  "问题4",
  "问题5"
]
`;
}
