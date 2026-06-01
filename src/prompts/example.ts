/**
 * 示范回答 Prompt
 * 负责：生成示范答案供用户参考
 */

export interface ExamplePromptParams {
  topic: string;
  question: string;
  level: string;
}

export function buildExamplePrompt(params: ExamplePromptParams): string {
  const { topic, question, level } = params;

  return `
你是一位专业的英语口语老师。请为以下问题提供一个自然的示范回答。

主题：${topic}
问题：${question}
难度级别：${level}

要求：
1. 使用 ${level} 水平的英语
2. 回答要自然、真实，像一个真实的学生会说的
3. 最多30个单词
4. 只返回回答内容，不要有任何其他文字

示例输出：
I would like to visit Japan because I am interested in its culture and food.
`;
}
