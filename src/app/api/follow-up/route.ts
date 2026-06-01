import { chat, cleanJson } from "@/lib/ai";
import { buildFollowUpPrompt } from "@/prompts/followup";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { topic, currentQuestion, userAnswer, level = "Intermediate" } = body;

    if (!topic || !currentQuestion || !userAnswer) {
      return Response.json(
        { error: "请提供主题、当前问题和用户回答" },
        { status: 400 }
      );
    }

    // 使用拆分后的 Prompt
    const prompt = buildFollowUpPrompt({
      topic,
      currentQuestion,
      studentAnswer: userAnswer,
      level,
    });

    const result = await chat([
      {
        role: "user",
        content: prompt
      }
    ]);

    // 清理并返回追问问题
    const followUpQuestion = cleanJson(result).trim();

    return Response.json({ followUpQuestion });
  } catch (error: any) {
    console.error("生成追问失败:", error);
    return Response.json(
      { error: error.message || "生成追问失败，请重试" },
      { status: 500 }
    );
  }
}
