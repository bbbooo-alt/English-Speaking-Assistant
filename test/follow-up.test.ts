/**
 * 追问功能单元测试
 * 测试追问生成逻辑、追问条件判断、Topic Guard
 */

describe("追问功能测试", () => {
  // 测试追问条件判断
  describe("追问条件判断", () => {
    const shouldFollowUp = (answer: string, currentFollowUpCount: number): boolean => {
      const wordCount = answer.trim().split(" ").length;
      return wordCount >= 4 && currentFollowUpCount === 0;
    };

    test("回答 >= 4 个词且未追问过，应该追问", () => {
      expect(shouldFollowUp("I want to visit Japan", 0)).toBe(true);
      expect(shouldFollowUp("I really love traveling abroad", 0)).toBe(true);
      expect(shouldFollowUp("My favorite destination is Paris France", 0)).toBe(true);
    });

    test("回答 < 4 个词，不应该追问", () => {
      expect(shouldFollowUp("Japan", 0)).toBe(false);
      expect(shouldFollowUp("Tokyo", 0)).toBe(false);
      expect(shouldFollowUp("I don't know", 0)).toBe(false);
    });

    test("已经追问过（followUpCount > 0），不应该再追问", () => {
      expect(shouldFollowUp("I want to visit Japan", 1)).toBe(false);
      expect(shouldFollowUp("I really love traveling abroad", 1)).toBe(false);
    });

    test("空回答或只有空格，不应该追问", () => {
      expect(shouldFollowUp("", 0)).toBe(false);
      expect(shouldFollowUp("   ", 0)).toBe(false);
    });
  });

  // 测试追问请求体构建
  describe("追问请求体构建", () => {
    interface FollowUpRequest {
      topic: string;
      currentQuestion: string;
      userAnswer: string;
      level: string;
    }

    const buildFollowUpRequest = (
      topic: string,
      currentQuestion: string,
      userAnswer: string,
      level: string = "Intermediate"
    ): FollowUpRequest => ({
      topic,
      currentQuestion,
      userAnswer,
      level,
    });

    test("正确构建追问请求体", () => {
      const request = buildFollowUpRequest(
        "Travel",
        "Where would you like to travel?",
        "I want to visit Japan.",
        "Intermediate"
      );

      expect(request).toEqual({
        topic: "Travel",
        currentQuestion: "Where would you like to travel?",
        userAnswer: "I want to visit Japan.",
        level: "Intermediate",
      });
    });

    test("默认使用 Intermediate 难度", () => {
      const request = buildFollowUpRequest(
        "Food",
        "What is your favorite food?",
        "I love Italian pasta."
      );

      expect(request.level).toBe("Intermediate");
    });
  });

  // 测试追问响应处理
  describe("追问响应处理", () => {
    interface FollowUpResponse {
      followUpQuestion: string | null;
      error?: string;
    }

    const processFollowUpResponse = (response: any): FollowUpResponse => {
      if (response.error) {
        return { followUpQuestion: null, error: response.error };
      }
      return { followUpQuestion: response.followUpQuestion || null };
    };

    test("成功响应包含追问问题", () => {
      const response = processFollowUpResponse({
        followUpQuestion: "Which city would you like to visit?",
      });

      expect(response.followUpQuestion).toBe("Which city would you like to visit?");
      expect(response.error).toBeUndefined();
    });

    test("错误响应返回 null", () => {
      const response = processFollowUpResponse({
        error: "生成追问失败",
      });

      expect(response.followUpQuestion).toBeNull();
      expect(response.error).toBe("生成追问失败");
    });

    test("空响应返回 null", () => {
      const response = processFollowUpResponse({});

      expect(response.followUpQuestion).toBeNull();
    });
  });

  // 测试追问问题验证
  describe("追问问题验证", () => {
    const isValidFollowUpQuestion = (question: string | null): boolean => {
      if (!question) return false;
      
      // 检查长度（最多15个词）
      const wordCount = question.trim().split(" ").length;
      if (wordCount > 15) return false;
      
      // 检查是否以问号结尾
      if (!question.trim().endsWith("?")) return false;
      
      // 检查是否包含常见的不当追问标记
      const invalidPatterns = [
        "explain in detail",
        "describe in detail",
        "tell me more about",
        "can you elaborate",
      ];
      
      const lowerQuestion = question.toLowerCase();
      return !invalidPatterns.some(pattern => lowerQuestion.includes(pattern));
    };

    test("有效的追问问题", () => {
      expect(isValidFollowUpQuestion("Which city would you like to visit?")).toBe(true);
      expect(isValidFollowUpQuestion("What food do you like there?")).toBe(true);
      expect(isValidFollowUpQuestion("Who will go with you?")).toBe(true);
    });

    test("问题太长（>15词）无效", () => {
      expect(isValidFollowUpQuestion("Can you explain in detail what you mean by that statement you just made?")).toBe(false);
    });

    test("不是问题（无问号）无效", () => {
      expect(isValidFollowUpQuestion("Which city would you like to visit")).toBe(false);
    });

    test("null 或空字符串无效", () => {
      expect(isValidFollowUpQuestion(null)).toBe(false);
      expect(isValidFollowUpQuestion("")).toBe(false);
    });

    test("包含不当追问模式无效", () => {
      expect(isValidFollowUpQuestion("Can you explain in detail?")).toBe(false);
      expect(isValidFollowUpQuestion("Please describe in detail.")).toBe(false);
    });
  });

  // 测试 Topic Guard
  describe("Topic Guard - 防跑题", () => {
    const isOnTopic = (followUpQuestion: string, topic: string): boolean => {
      const topicKeywords: Record<string, string[]> = {
        "Travel": ["travel", "visit", "trip", "destination", "place", "city", "country", "go", "vacation"],
        "Food": ["food", "eat", "dish", "cuisine", "restaurant", "meal", "cook", "taste"],
        "Hobbies": ["hobby", "like", "enjoy", "do", "activity", "free time", "weekend"],
      };

      const keywords = topicKeywords[topic] || [];
      const lowerQuestion = followUpQuestion.toLowerCase();
      
      return keywords.some(keyword => lowerQuestion.includes(keyword));
    };

    test("Travel 主题的追问应该相关", () => {
      expect(isOnTopic("Which city would you like to visit?", "Travel")).toBe(true);
      expect(isOnTopic("What country do you want to go to?", "Travel")).toBe(true);
    });

    test("Food 主题的追问应该相关", () => {
      expect(isOnTopic("What food do you like there?", "Food")).toBe(true);
      expect(isOnTopic("Do you cook at home?", "Food")).toBe(true);
    });

    test("不相关的追问应该被识别", () => {
      // Travel 主题问关于狗的问题
      expect(isOnTopic("Tell me about your dog.", "Travel")).toBe(false);
      // Food 主题问关于工作的问题
      expect(isOnTopic("What is your job?", "Food")).toBe(false);
    });
  });
});

// 运行测试
console.log("追问功能测试套件已加载");
console.log("运行: npm test 或 npx jest test/follow-up.test.ts");
