import { chat, cleanJson } from "@/lib/ai";
import { buildEvaluationPrompt, buildSummaryPrompt } from "@/prompts/evaluation";

// 安全的 JSON 解析，失败返回 null
function safeParseJson(text: string): any | null {
  try {
    const cleaned = cleanJson(text);
    return JSON.parse(cleaned);
  } catch (error) {
    console.error("JSON 解析失败:", error);
    return null;
  }
}

// 默认评价 fallback
function getDefaultEvaluation() {
  return {
    fluency: 5,
    vocabulary: 5,
    grammar: 5,
    sentenceVariety: 5,
    strengths: ["完成了本次口语练习"],
    mistakes: [],
    suggestions: ["继续练习，提升口语表达能力"],
    correctedSentences: []
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { messages, session } = body;

    if (!messages || !Array.isArray(messages)) {
      return Response.json(
        { error: "请提供对话记录" },
        { status: 400 }
      );
    }

    // 只提取用户回答
    const userAnswers = messages
      .filter((m: any) => m.role === "user")
      .map((m: any) => m.content);

    if (userAnswers.length === 0) {
      return Response.json(
        { error: "没有找到用户回答" },
        { status: 400 }
      );
    }

    // 使用拆分后的 Prompt
    const prompt = buildEvaluationPrompt({
      topic: session?.topic || "General",
      level: session?.level || "Intermediate",
      mode: session?.mode || "daily",
      userAnswers,
      grammarMistakes: session?.grammarMistakes || [],
    });

    const result = await chat([
      {
        role: "user",
        content: prompt
      }
    ]);

    // 安全解析 JSON
    let evaluation = safeParseJson(result);

    // 如果解析失败，使用默认评价
    if (!evaluation) {
      console.warn("AI 返回格式异常，使用默认评价");
      evaluation = getDefaultEvaluation();
    }

    // 确保所有必要字段存在
    evaluation = {
      fluency: evaluation.fluency ?? 5,
      vocabulary: evaluation.vocabulary ?? 5,
      grammar: evaluation.grammar ?? 5,
      sentenceVariety: evaluation.sentenceVariety ?? 5,
      strengths: evaluation.strengths?.slice(0, 3) || ["完成了本次口语练习"],
      mistakes: evaluation.mistakes?.slice(0, 3) || [],
      suggestions: evaluation.suggestions?.slice(0, 3) || [],
      correctedSentences: evaluation.correctedSentences?.slice(0, 3) || []
    };

    // 使用拆分后的 Prompt 生成教学总结
    const summaryPrompt = buildSummaryPrompt(
      userAnswers.length,
      evaluation.strengths,
      userAnswers
    );

    const summaryResult = await chat([
      {
        role: "user",
        content: summaryPrompt
      }
    ]);

    evaluation.summary = summaryResult.trim();

    return Response.json({ evaluation });
  } catch (error: any) {
    console.error("评价失败:", error);
    // 即使出错也返回默认评价，保证用户体验
    return Response.json({
      evaluation: getDefaultEvaluation(),
      warning: "评价生成异常，显示默认评价"
    });
  }
}
