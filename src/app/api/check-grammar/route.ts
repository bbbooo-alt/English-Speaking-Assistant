import { chat } from "@/lib/ai";
import { buildCorrectionPrompt, parseCorrectionResult } from "@/prompts/correction";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text } = body;

    if (!text || typeof text !== "string") {
      return Response.json(
        { error: "请提供要检查的文本" },
        { status: 400 }
      );
    }

    // 使用拆分后的 Prompt
    const prompt = buildCorrectionPrompt({ text });

    const result = await chat([
      {
        role: "user",
        content: prompt
      }
    ]);

    // 使用拆分后的解析函数
    const mistake = parseCorrectionResult(result);

    return Response.json({ mistake });
  } catch (error: any) {
    console.error("语法检查失败:", error);
    return Response.json(
      { error: error.message || "语法检查失败，请重试" },
      { status: 500 }
    );
  }
}
