import { chat, cleanJson } from "@/lib/ai";
import { buildOutlinePrompt } from "@/prompts/outline";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const topic = body.topic;
    const level = body.level || "Intermediate";
    const mode = body.mode || "daily";

    if (!topic) {
      return Response.json(
        { error: "请提供主题" },
        { status: 400 }
      );
    }

    // 使用拆分后的 Prompt
    const prompt = buildOutlinePrompt({ topic, level, mode });

    const result = await chat([
      {
        role: "user",
        content: prompt
      }
    ]);

    const cleanedResult = cleanJson(result);
    const questions = JSON.parse(cleanedResult);
    return Response.json({ questions });
  } catch (error: any) {
    console.error("生成问题失败:", error);
    return Response.json(
      { error: error.message || "生成问题失败，请重试" },
      { status: 500 }
    );
  }
}
