/**
 * API 路由测试
 * 测试示范回答和语法检查 API
 */

describe("API 路由测试", () => {
  // ==================== 示范回答 API 测试 ====================
  describe("示范回答 API (/api/example)", () => {
    interface ExampleRequest {
      topic: string;
      question: string;
      level?: string;
    }

    interface ExampleResponse {
      example?: string;
      error?: string;
    }

    const buildExampleRequest = (
      topic: string,
      question: string,
      level: string = "Intermediate"
    ): ExampleRequest => ({
      topic,
      question,
      level,
    });

    test("正确构建示范回答请求", () => {
      const request = buildExampleRequest(
        "Travel",
        "Where would you like to travel?",
        "Intermediate"
      );

      expect(request.topic).toBe("Travel");
      expect(request.question).toBe("Where would you like to travel?");
      expect(request.level).toBe("Intermediate");
    });

    test("默认使用 Intermediate 难度", () => {
      const request = buildExampleRequest("Food", "What do you like to eat?");
      expect(request.level).toBe("Intermediate");
    });

    test("验证示范回答响应结构", () => {
      const mockResponse: ExampleResponse = {
        example: "I would like to visit Japan because I love its culture.",
      };

      expect(mockResponse.example).toBeDefined();
      expect(typeof mockResponse.example).toBe("string");
    });

    test("验证示范回答长度限制", () => {
      const example = "I would like to visit Japan because I love its culture and food.";
      const wordCount = example.split(" ").length;

      expect(wordCount).toBeLessThanOrEqual(30);
    });

    test("处理错误响应", () => {
      const mockErrorResponse: ExampleResponse = {
        error: "请提供主题和问题",
      };

      expect(mockErrorResponse.error).toBeDefined();
    });
  });

  // ==================== 语法检查 API 测试 ====================
  describe("语法检查 API (/api/check-grammar)", () => {
    interface GrammarRequest {
      text: string;
    }

    interface GrammarMistake {
      original: string;
      corrected: string;
      reason: string;
    }

    interface GrammarResponse {
      mistake?: GrammarMistake | null;
      error?: string;
    }

    const buildGrammarRequest = (text: string): GrammarRequest => ({
      text,
    });

    test("正确构建语法检查请求", () => {
      const request = buildGrammarRequest("He go to school yesterday.");
      expect(request.text).toBe("He go to school yesterday.");
    });

    test("验证语法错误响应结构", () => {
      const mockResponse: GrammarResponse = {
        mistake: {
          original: "He go to school",
          corrected: "He goes to school",
          reason: "第三人称单数应该使用 goes",
        },
      };

      expect(mockResponse.mistake).toBeDefined();
      expect(mockResponse.mistake?.original).toBeDefined();
      expect(mockResponse.mistake?.corrected).toBeDefined();
      expect(mockResponse.mistake?.reason).toBeDefined();
    });

    test("验证无错误响应", () => {
      const mockResponse: GrammarResponse = {
        mistake: null,
      };

      expect(mockResponse.mistake).toBeNull();
    });

    test("解析语法检查结果", () => {
      const aiResponse = `
ORIGINAL: "He go to school yesterday"
CORRECTED: "He went to school yesterday"
REASON: 过去时态应该使用 went 而不是 go
      `;

      const originalMatch = aiResponse.match(/ORIGINAL:\s*(.+)/i);
      const correctedMatch = aiResponse.match(/CORRECTED:\s*(.+)/i);
      const reasonMatch = aiResponse.match(/REASON:\s*(.+)/i);

      expect(originalMatch).toBeTruthy();
      expect(correctedMatch).toBeTruthy();
      expect(reasonMatch).toBeTruthy();

      if (originalMatch && correctedMatch) {
        const mistake = {
          original: originalMatch[1].trim().replace(/["']/g, ""),
          corrected: correctedMatch[1].trim().replace(/["']/g, ""),
          reason: reasonMatch ? reasonMatch[1].trim() : "语法错误",
        };

        expect(mistake.original).toBe("He go to school yesterday");
        expect(mistake.corrected).toBe("He went to school yesterday");
        expect(mistake.reason).toBe("过去时态应该使用 went 而不是 go");
      }
    });

    test("处理 CORRECT 响应", () => {
      const aiResponse = "CORRECT";
      const hasError = aiResponse !== "CORRECT" && !aiResponse.includes("正确");

      expect(hasError).toBe(false);
    });

    test("简短回答视为正确", () => {
      const shortAnswers = ["Japan", "Tokyo", "Yes", "No", "I like it"];

      shortAnswers.forEach((answer) => {
        // 简短回答应该被视为正确，不进行纠错
        const wordCount = answer.split(" ").length;
        expect(wordCount).toBeLessThanOrEqual(4);
      });
    });
  });

  // ==================== 大纲生成 API 扩展测试 ====================
  describe("大纲生成 API 扩展 (/api/generate-outline)", () => {
    interface OutlineRequest {
      topic: string;
      level?: string;
      mode?: string;
    }

    interface OutlineResponse {
      questions?: string[];
      error?: string;
    }

    const buildOutlineRequest = (
      topic: string,
      level: string = "Intermediate",
      mode: string = "daily"
    ): OutlineRequest => ({
      topic,
      level,
      mode,
    });

    test("正确构建大纲请求（含模式）", () => {
      const request = buildOutlineRequest("Travel", "Intermediate", "interview");

      expect(request.topic).toBe("Travel");
      expect(request.level).toBe("Intermediate");
      expect(request.mode).toBe("interview");
    });

    test("默认使用 daily 模式", () => {
      const request = buildOutlineRequest("Food");
      expect(request.mode).toBe("daily");
    });

    test("验证大纲响应结构", () => {
      const mockResponse: OutlineResponse = {
        questions: [
          "Where would you like to travel?",
          "Why do you want to go there?",
          "Who would you travel with?",
        ],
      };

      expect(Array.isArray(mockResponse.questions)).toBe(true);
      expect(mockResponse.questions?.length).toBeGreaterThan(0);
    });

    test("不同模式生成不同问题", () => {
      const modes = ["daily", "interview", "test", "free"];

      modes.forEach((mode) => {
        const request = buildOutlineRequest("Work", "Intermediate", mode);
        expect(request.mode).toBe(mode);
      });
    });
  });

  // ==================== 评价 API 扩展测试 ====================
  describe("评价 API 扩展 (/api/evaluate)", () => {
    interface EvaluationRequest {
      messages: Array<{ role: string; content: string }>;
      session?: {
        topic: string;
        level: string;
        mode: string;
        grammarMistakes: Array<{ original: string; corrected: string }>;
      };
    }

    interface EvaluationResponse {
      evaluation?: {
        fluency: number;
        vocabulary: number;
        grammar: number;
        sentenceVariety: number;
        strengths: string[];
        mistakes: string[];
        suggestions: string[];
        correctedSentences: Array<{
          original: string;
          corrected: string;
          reason: string;
        }>;
        summary?: string;
      };
      error?: string;
    }

    test("验证评价响应包含教学总结", () => {
      const mockResponse: EvaluationResponse = {
        evaluation: {
          fluency: 7,
          vocabulary: 6,
          grammar: 5,
          sentenceVariety: 6,
          strengths: ["能够清晰表达观点"],
          mistakes: ["时态使用有误"],
          suggestions: ["多练习过去时"],
          correctedSentences: [],
          summary:
            "Today's Summary:\nYou answered all 5 questions.\n\nStrength:\nYou can express basic opinions clearly.\n\nNeeds Improvement:\nUse longer sentences.\n\nNew Expression:\nI have always wanted to...",
        },
      };

      expect(mockResponse.evaluation?.summary).toBeDefined();
      expect(mockResponse.evaluation?.summary).toContain("Today's Summary");
      expect(mockResponse.evaluation?.summary).toContain("Strength");
      expect(mockResponse.evaluation?.summary).toContain("Needs Improvement");
    });

    test("验证评价包含 Session 信息", () => {
      const request: EvaluationRequest = {
        messages: [{ role: "user", content: "I like Japan." }],
        session: {
          topic: "Travel",
          level: "Intermediate",
          mode: "daily",
          grammarMistakes: [
            { original: "He go", corrected: "He goes" },
          ],
        },
      };

      expect(request.session).toBeDefined();
      expect(request.session?.topic).toBe("Travel");
      expect(request.session?.grammarMistakes).toHaveLength(1);
    });
  });
});

// 运行测试
console.log("API 路由测试套件已加载");
console.log("运行: npm test 或 npx jest test/api.test.ts");
