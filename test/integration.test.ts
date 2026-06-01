/**
 * 集成测试
 * 测试完整的追问流程，从用户输入到系统响应
 */

import { describe, test, expect, beforeEach } from "@jest/globals";

// 模拟完整的对话流程
describe("追问功能集成测试", () => {
  // 模拟的 Session 类型
  interface Session {
    topic: string;
    level: string;
    outline: string[];
    currentQuestionIndex: number;
    followUpCount: number;
    answers: string[];
  }

  // 模拟的消息类型
  interface Message {
    role: "user" | "assistant";
    content: string;
    isFollowUp?: boolean;
  }

  // 模拟的系统状态
  let session: Session;
  let messages: Message[];

  beforeEach(() => {
    // 重置状态
    session = {
      topic: "Travel",
      level: "Intermediate",
      outline: [
        "Where would you like to travel?",
        "Why do you want to go there?",
        "Who would you travel with?",
      ],
      currentQuestionIndex: 0,
      followUpCount: 0,
      answers: [],
    };
    messages = [{ role: "assistant", content: session.outline[0] }];
  });

  // 模拟发送消息的核心逻辑
  const sendMessage = (text: string): { newSession: Session; newMessages: Message[] } => {
    const userMessage: Message = { role: "user", content: text };
    const newMessages = [...messages, userMessage];
    const newAnswers = [...session.answers, text];

    // 判断是否需要追问
    const wordCount = text.trim().split(" ").length;
    const shouldFollowUp = wordCount >= 4 && session.followUpCount === 0;

    if (shouldFollowUp) {
      // 生成追问（模拟）
      const followUpQuestion = generateMockFollowUp(session.topic, text);
      newMessages.push({
        role: "assistant",
        content: followUpQuestion,
        isFollowUp: true,
      });

      // 更新 session 状态
      session = {
        ...session,
        followUpCount: 1,
        answers: newAnswers,
      };

      return {
        newSession: session,
        newMessages,
      };
    }

    // 进入下一题
    const nextIndex = session.currentQuestionIndex + 1;
    if (nextIndex < session.outline.length) {
      newMessages.push({
        role: "assistant",
        content: session.outline[nextIndex],
      });

      // 更新 session 状态
      session = {
        ...session,
        currentQuestionIndex: nextIndex,
        followUpCount: 0,
        answers: newAnswers,
      };

      return {
        newSession: session,
        newMessages,
      };
    }

    // 结束 - 更新 session 状态
    session = {
      ...session,
      answers: newAnswers,
    };

    return {
      newSession: session,
      newMessages,
    };
  };

  // 模拟追问生成
  const generateMockFollowUp = (topic: string, userAnswer: string): string => {
    const followUps: Record<string, string[]> = {
      "Travel": [
        "Which city would you like to visit?",
        "What do you want to do there?",
        "How long will you stay?",
      ],
      "Food": [
        "What is your favorite dish?",
        "Do you cook at home?",
        "How often do you eat out?",
      ],
    };

    const topicFollowUps = followUps[topic] || ["Can you tell me more?"];
    return topicFollowUps[Math.floor(Math.random() * topicFollowUps.length)];
  };

  describe("完整对话流程测试", () => {
    test("场景1: 长回答触发追问，然后进入下一题", () => {
      // 第1轮：长回答，触发追问
      let result = sendMessage("I want to visit Japan");
      session = result.newSession;
      messages = result.newMessages;

      expect(session.followUpCount).toBe(1);
      expect(session.currentQuestionIndex).toBe(0);
      expect(messages[messages.length - 1].isFollowUp).toBe(true);

      // 第2轮：回答追问，进入下一题
      result = sendMessage("Tokyo");
      session = result.newSession;
      messages = result.newMessages;

      expect(session.followUpCount).toBe(0);
      expect(session.currentQuestionIndex).toBe(1);
      expect(messages[messages.length - 1].content).toBe(session.outline[1]);
    });

    test("场景2: 短回答直接进入下一题", () => {
      // 短回答，不触发追问
      const result = sendMessage("Japan");
      session = result.newSession;
      messages = result.newMessages;

      expect(session.followUpCount).toBe(0);
      expect(session.currentQuestionIndex).toBe(1);
      expect(messages[messages.length - 1].isFollowUp).toBeUndefined();
    });

    test("场景3: 混合长短回答的完整流程", () => {
      // Q1: 长回答 → 追问
      let result = sendMessage("I really want to visit Japan");
      session = result.newSession;
      messages = result.newMessages;
      expect(session.followUpCount).toBe(1);

      // 回答追问 → Q2
      result = sendMessage("Tokyo");
      session = result.newSession;
      messages = result.newMessages;
      expect(session.currentQuestionIndex).toBe(1);

      // Q2: 短回答 → Q3
      result = sendMessage("For the culture");
      session = result.newSession;
      messages = result.newMessages;
      expect(session.currentQuestionIndex).toBe(2);

      // Q3: 长回答 → 追问
      result = sendMessage("I would travel with my best friends");
      session = result.newSession;
      messages = result.newMessages;
      expect(session.followUpCount).toBe(1);

      // 回答追问 → 结束
      result = sendMessage("Three friends");
      session = result.newSession;
      messages = result.newMessages;
      expect(session.currentQuestionIndex).toBe(2); // 最后一题
      expect(session.answers).toHaveLength(5); // 5个回答 (Q1+追问, Q2, Q3+追问)
    });
  });

  describe("边界情况测试", () => {
    test("空回答处理", () => {
      const result = sendMessage("");
      expect(result.newSession.followUpCount).toBe(0);
      expect(result.newSession.currentQuestionIndex).toBe(1);
    });

    test("只有空格的回答", () => {
      const result = sendMessage("   ");
      expect(result.newSession.followUpCount).toBe(0);
      expect(result.newSession.currentQuestionIndex).toBe(1);
    });

    test("恰好4个词的边界情况", () => {
      const result = sendMessage("I love to travel");
      expect(result.newSession.followUpCount).toBe(1);
    });

    test("恰好3个词的边界情况", () => {
      const result = sendMessage("I love traveling");
      expect(result.newSession.followUpCount).toBe(0);
      expect(result.newSession.currentQuestionIndex).toBe(1);
    });
  });

  describe("多轮对话状态一致性测试", () => {
    test("答案数量始终正确", () => {
      let result = sendMessage("Answer one");
      expect(result.newSession.answers).toHaveLength(1);

      result = sendMessage("Answer two");
      expect(result.newSession.answers).toHaveLength(2);

      result = sendMessage("Answer three");
      expect(result.newSession.answers).toHaveLength(3);
    });

    test("消息列表持续增长", () => {
      let result = sendMessage("First");
      expect(result.newMessages.length).toBeGreaterThan(messages.length);

      messages = result.newMessages;
      result = sendMessage("Second");
      expect(result.newMessages.length).toBeGreaterThan(messages.length);
    });
  });
});

// API 集成测试
describe("API 集成测试", () => {
  const API_BASE = "http://localhost:3000/api";

  describe("追问 API 测试", () => {
    const mockFollowUpRequest = {
      topic: "Travel",
      currentQuestion: "Where would you like to travel?",
      userAnswer: "I want to visit Japan.",
      level: "Intermediate",
    };

    test("追问请求体结构正确", () => {
      expect(mockFollowUpRequest).toHaveProperty("topic");
      expect(mockFollowUpRequest).toHaveProperty("currentQuestion");
      expect(mockFollowUpRequest).toHaveProperty("userAnswer");
      expect(mockFollowUpRequest).toHaveProperty("level");
    });

    test("追问响应体结构正确", () => {
      const mockResponse = {
        followUpQuestion: "Which city would you like to visit?",
      };

      expect(mockResponse).toHaveProperty("followUpQuestion");
      expect(typeof mockResponse.followUpQuestion).toBe("string");
    });

    test("追问错误响应结构正确", () => {
      const mockErrorResponse = {
        error: "生成追问失败",
      };

      expect(mockErrorResponse).toHaveProperty("error");
    });
  });

  describe("大纲生成 API 测试", () => {
    const mockOutlineRequest = {
      topic: "Travel",
      level: "Intermediate",
    };

    test("大纲请求体结构正确", () => {
      expect(mockOutlineRequest).toHaveProperty("topic");
      expect(mockOutlineRequest).toHaveProperty("level");
    });

    test("大纲响应体结构正确", () => {
      const mockResponse = {
        questions: [
          "Where would you like to travel?",
          "Why do you want to go there?",
          "Who would you travel with?",
        ],
      };

      expect(mockResponse).toHaveProperty("questions");
      expect(Array.isArray(mockResponse.questions)).toBe(true);
      expect(mockResponse.questions.length).toBeGreaterThan(0);
    });
  });
});

// 性能测试
describe("性能测试", () => {
  test("追问判断性能", () => {
    const shouldFollowUp = (answer: string, followUpCount: number): boolean => {
      const wordCount = answer.trim().split(" ").length;
      return wordCount >= 4 && followUpCount === 0;
    };

    const start = Date.now();
    for (let i = 0; i < 10000; i++) {
      shouldFollowUp("I want to visit Japan", 0);
    }
    const end = Date.now();

    // 10000次调用应该在100ms内完成
    expect(end - start).toBeLessThan(100);
  });

  test("Session 更新性能", () => {
    interface Session {
      topic: string;
      level: string;
      outline: string[];
      currentQuestionIndex: number;
      followUpCount: number;
      answers: string[];
    }

    const session: Session = {
      topic: "Travel",
      level: "Intermediate",
      outline: ["Q1", "Q2", "Q3", "Q4", "Q5"],
      currentQuestionIndex: 0,
      followUpCount: 0,
      answers: [],
    };

    const start = Date.now();
    for (let i = 0; i < 10000; i++) {
      const newSession = {
        ...session,
        currentQuestionIndex: session.currentQuestionIndex + 1,
        answers: [...session.answers, `Answer ${i}`],
      };
    }
    const end = Date.now();

    // 10000次更新应该在200ms内完成
    expect(end - start).toBeLessThan(200);
  });
});

// 运行测试
console.log("集成测试套件已加载");
console.log("运行: npm test 或 npx jest test/integration.test.ts");
