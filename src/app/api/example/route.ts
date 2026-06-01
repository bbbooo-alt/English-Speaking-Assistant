import { chat } from "@/lib/ai";
import { buildExamplePrompt } from "@/prompts/example";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { topic, question, level = "Intermediate" } = body;

    if (!topic || !question) {
      return Response.json(
        { error: "请提供主题和问题" },
        { status: 400 }
      );
    }

    // 使用拆分后的 Prompt
    const prompt = buildExamplePrompt({ topic, question, level });

    const result = await chat([
      {
        role: "user",
        content: prompt
      }
    ]);

    const example = result.trim();

    return Response.json({ example });
  } catch (error: any) {
    console.error("生成示范回答失败:", error);
    return Response.json(
      { error: error.message || "生成示范回答失败，请重试" },
      { status: 500 }
    );
  }
}
