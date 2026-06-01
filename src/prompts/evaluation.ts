/**
 * 评价生成 Prompt
 * 负责：生成口语练习最终评价
 */

export interface EvaluationPromptParams {
  topic: string;
  level: string;
  mode: string;
  userAnswers: string[];
  grammarMistakes: Array<{
    original: string;
    corrected: string;
    reason: string;
  }>;
}

export function buildEvaluationPrompt(params: EvaluationPromptParams): string {
  const { topic, level, mode, userAnswers, grammarMistakes } = params;

  const answersText = userAnswers
    .map((ans, idx) => `回答${idx + 1}: ${ans}`)
    .join("\n");

  const mistakesText =
    grammarMistakes.length > 0
      ? grammarMistakes
          .map((m) => `- "${m.original}" → "${m.corrected}" (${m.reason})`)
          .join("\n")
      : "无";

  return `
你是一位专业的英语口语老师。请对以下学生的口语表现进行评价。

主题：${topic}
难度级别：${level}
学习模式：${mode}

学生的回答：
${answersText}

记录到的语法错误：
${mistakesText}

重要说明：这是口语练习（Spoken English），不是书面作文。口语的特点包括：
- 允许不完整句子（如 "Japan" 代替 "I want to go to Japan"）
- 允许自然停顿和重复
- 允许简单的连接词（如 "um", "well", "you know"）
- 不追求复杂从句，简单直接更好
- 流利度和自然度比语法完美更重要

请从以下几个维度进行评价（1-10分，要有区分度）：
1. 流利度（Fluency）- 是否流畅、自然，不卡壳
2. 词汇量（Vocabulary）- 用词是否准确、丰富
3. 语法准确性（Grammar）- 基本语法是否正确（允许口语化简化）
4. 句式多样性（Sentence Variety）- 是否有变化，还是一直用简单句

请给出：
1. 各项得分（根据口语表现评分，简短但自然的回答也可以得高分）
2. 优点（最多3条，用中文描述，引用学生原句时用英文）
3. 存在的问题（最多3条，用中文描述，引用学生原句时用英文。考虑口语场景，不要过度纠错）
4. 改进建议（最多3条，用中文描述，必须引用学生原句并给出更好的表达方式）
5. 错误纠正（correctedSentences）：挑选最多3个真正有影响的错误，给出纠正和原因

评价原则：
- 这是口语评价，不是作文批改
- 简短回答如 "Japan" 在口语中是完全正常的，不要因此打低分
- 重点关注：能否有效沟通、表达是否自然
- 不要硬挑毛病，口语中的小错误很正常
- 如果学生能流利表达意思，应该给高分

只返回JSON格式，不要有任何其他内容。

返回格式：
{
  "fluency": 7,
  "vocabulary": 6,
  "grammar": 5,
  "sentenceVariety": 6,
  "strengths": ["你能够直接表达想法，如'Japan'简洁明了"],
  "mistakes": ["时态使用有误，如'I go'应改为'I went'"],
  "suggestions": ["你的回答'I very like it'可以改为'I like it very much'"],
  "correctedSentences": [
    {
      "original": "He go to school yesterday",
      "corrected": "He went to school yesterday",
      "reason": "过去时态应该使用 went 而不是 go"
    }
  ]
}
`;
}

/**
 * 生成教学总结 Prompt
 */
export function buildSummaryPrompt(
  answerCount: number,
  strengths: string[],
  userAnswers: string[]
): string {
  return `
你是一位专业的英语口语老师。请为学生的练习生成一个简短的教学总结。

学生回答了 ${answerCount} 个问题。

学生回答示例：
${userAnswers.slice(0, 3).join("\n")}

优点：
${strengths.join("\n")}

请生成一个简短的教学总结（3-5句话），格式如下：

Today's Summary:
You answered all ${answerCount} questions.

Strength:
[一句话总结优点]

Needs Improvement:
[一句话总结需要改进的地方]

New Expression:
[推荐一个实用的表达方式]

用英文生成，简洁明了。
`;
}
