const API_URL = "https://api.longcat.chat/openai/v1/chat/completions";

export async function chat(messages: any[]) {
  const apiKey = process.env.LONGCAT_API_KEY;
  
  if (!apiKey || apiKey === "your_api_key_here") {
    throw new Error("LONGCAT_API_KEY 未配置，请在 .env.local 文件中设置有效的 API Key");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "LongCat-Flash-Chat",
      messages,
      temperature: 0.7,
      max_tokens: 1000
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`API 请求失败: ${data.error?.message || response.statusText}`);
  }

  if (!data.choices || !data.choices[0] || !data.choices[0].message) {
    throw new Error("API 返回格式异常");
  }

  return data.choices[0].message.content;
}

export function cleanJson(text: string) {
  return text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();
}
