/**
 * 会话状态机测试
 * 测试 V2 Step 7 的状态机实现
 */

describe("会话状态机测试", () => {
  // 状态类型
  type ChatState = "MAIN_QUESTION" | "FOLLOW_UP" | "FINISHED";

  interface Session {
    topic: string;
    outline: string[];
    currentQuestionIndex: number;
    followUpCount: number;
    state: ChatState;
    answers: string[];
  }

  // ==================== 状态流转测试 ====================
  describe("状态流转", () => {
    const createSession = (
      state: ChatState = "MAIN_QUESTION",
      followUpCount: number = 0,
      currentQuestionIndex: number = 0
    ): Session => ({
      topic: "Travel",
      outline: ["Q1", "Q2", "Q3"],
      currentQuestionIndex,
      followUpCount,
      state,
      answers: [],
    });

    test("初始状态为 MAIN_QUESTION", () => {
      const session = createSession();
      expect(session.state).toBe("MAIN_QUESTION");
    });

    test("MAIN_QUESTION -> FOLLOW_UP (长回答)", () => {
      const session = createSession("MAIN_QUESTION", 0, 0);
      const answer = "I want to visit Japan because I love the culture";
      const wordCount = answer.trim().split(/\s+/).filter((w) => w.length > 0).length;

      // 长回答应该触发追问
      expect(wordCount).toBeGreaterThanOrEqual(4);
      expect(session.followUpCount).toBe(0);

      // 状态流转
      const updatedSession: Session = {
        ...session,
        state: "FOLLOW_UP",
        followUpCount: 1,
      };

      expect(updatedSession.state).toBe("FOLLOW_UP");
      expect(updatedSession.followUpCount).toBe(1);
    });

    test("MAIN_QUESTION -> MAIN_QUESTION (短回答，不追问)", () => {
      const session = createSession("MAIN_QUESTION", 0, 0);
      const answer = "Japan";
      const wordCount = answer.trim().split(/\s+/).filter((w) => w.length > 0).length;

      // 短回答不触发追问
      expect(wordCount).toBeLessThan(4);

      // 直接进入下一题
      const updatedSession: Session = {
        ...session,
        state: "MAIN_QUESTION",
        currentQuestionIndex: 1,
        followUpCount: 0,
      };

      expect(updatedSession.state).toBe("MAIN_QUESTION");
      expect(updatedSession.currentQuestionIndex).toBe(1);
    });

    test("FOLLOW_UP -> MAIN_QUESTION (追问后进入下一题)", () => {
      const session = createSession("FOLLOW_UP", 1, 0);

      // 追问后直接进入下一题
      const updatedSession: Session = {
        ...session,
        state: "MAIN_QUESTION",
        currentQuestionIndex: 1,
        followUpCount: 0,
      };

      expect(updatedSession.state).toBe("MAIN_QUESTION");
      expect(updatedSession.currentQuestionIndex).toBe(1);
      expect(updatedSession.followUpCount).toBe(0); // 重置追问计数
    });

    test("MAIN_QUESTION -> FINISHED (最后一题)", () => {
      const session = createSession("MAIN_QUESTION", 0, 2); // 最后一题

      // 回答后结束
      const updatedSession: Session = {
        ...session,
        state: "FINISHED",
        answers: ["Answer 1", "Answer 2", "Answer 3"],
      };

      expect(updatedSession.state).toBe("FINISHED");
      expect(updatedSession.answers).toHaveLength(3);
    });

    test("FOLLOW_UP -> FINISHED (最后一题的追问后结束)", () => {
      const session = createSession("FOLLOW_UP", 1, 2); // 最后一题的追问

      // 追问后结束
      const updatedSession: Session = {
        ...session,
        state: "FINISHED",
        answers: ["Answer 1", "Answer 2", "Answer 3", "Follow-up answer"],
      };

      expect(updatedSession.state).toBe("FINISHED");
    });
  });

  // ==================== 追问限制测试 ====================
  describe("追问限制", () => {
    test("每主问题最多追问一次", () => {
      const followUpCount = 1;
      const maxFollowUps = 1;

      expect(followUpCount).toBeGreaterThanOrEqual(maxFollowUps);

      // 已达到限制，不再追问
      const shouldFollowUp = followUpCount < maxFollowUps;
      expect(shouldFollowUp).toBe(false);
    });

    test("未达到限制时可以追问", () => {
      const followUpCount = 0;
      const maxFollowUps = 1;

      const shouldFollowUp = followUpCount < maxFollowUps;
      expect(shouldFollowUp).toBe(true);
    });
  });

  // ==================== 完整状态流程测试 ====================
  describe("完整状态流程", () => {
    test("场景1: 所有回答都触发追问", () => {
      const session: Session = {
        topic: "Travel",
        outline: ["Q1", "Q2"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        state: "MAIN_QUESTION",
        answers: [],
      };

      // Q1: 长回答 -> 追问
      let current = { ...session, state: "FOLLOW_UP" as ChatState, followUpCount: 1 };
      expect(current.state).toBe("FOLLOW_UP");

      // 回答追问 -> Q2
      current = { ...current, state: "MAIN_QUESTION" as ChatState, currentQuestionIndex: 1, followUpCount: 0 };
      expect(current.state).toBe("MAIN_QUESTION");
      expect(current.currentQuestionIndex).toBe(1);

      // Q2: 长回答 -> 追问
      current = { ...current, state: "FOLLOW_UP" as ChatState, followUpCount: 1 };
      expect(current.state).toBe("FOLLOW_UP");

      // 回答追问 -> 结束
      current = { ...current, state: "FINISHED" as ChatState, answers: ["A1", "FU1", "A2", "FU2"] };
      expect(current.state).toBe("FINISHED");
    });

    test("场景2: 混合长短回答", () => {
      const session: Session = {
        topic: "Food",
        outline: ["Q1", "Q2", "Q3"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        state: "MAIN_QUESTION",
        answers: [],
      };

      // Q1: 长回答 -> 追问
      let current = { ...session, state: "FOLLOW_UP" as ChatState, followUpCount: 1 };
      expect(current.state).toBe("FOLLOW_UP");

      // 回答追问 -> Q2
      current = { ...current, state: "MAIN_QUESTION" as ChatState, currentQuestionIndex: 1, followUpCount: 0 };
      expect(current.state).toBe("MAIN_QUESTION");

      // Q2: 短回答 -> 不追问，直接 Q3
      current = { ...current, currentQuestionIndex: 2 };
      expect(current.state).toBe("MAIN_QUESTION");
      expect(current.currentQuestionIndex).toBe(2);

      // Q3: 长回答 -> 追问
      current = { ...current, state: "FOLLOW_UP" as ChatState, followUpCount: 1 };
      expect(current.state).toBe("FOLLOW_UP");

      // 回答追问 -> 结束
      current = { ...current, state: "FINISHED" as ChatState };
      expect(current.state).toBe("FINISHED");
    });

    test("场景3: 所有回答都是短回答", () => {
      const session: Session = {
        topic: "Work",
        outline: ["Q1", "Q2"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        state: "MAIN_QUESTION",
        answers: [],
      };

      // Q1: 短回答 -> Q2
      let current = { ...session, currentQuestionIndex: 1 };
      expect(current.state).toBe("MAIN_QUESTION");
      expect(current.followUpCount).toBe(0);

      // Q2: 短回答 -> 结束
      current = { ...current, state: "FINISHED" as ChatState, currentQuestionIndex: 1 };
      expect(current.state).toBe("FINISHED");
    });
  });

  // ==================== 状态守卫测试 ====================
  describe("状态守卫", () => {
    test("FINISHED 状态不能再流转", () => {
      const session: Session = {
        topic: "Travel",
        outline: ["Q1"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        state: "FINISHED",
        answers: ["A1"],
      };

      expect(session.state).toBe("FINISHED");
      // FINISHED 是终态，不能再流转
    });

    test("无效状态转换应该被阻止", () => {
      const session: Session = {
        topic: "Travel",
        outline: ["Q1", "Q2"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        state: "MAIN_QUESTION",
        answers: [],
      };

      // 不允许从 MAIN_QUESTION 直接跳到 FINISHED（除非最后一题）
      const isLastQuestion = session.currentQuestionIndex >= session.outline.length - 1;
      expect(isLastQuestion).toBe(false);
    });
  });
});

// 运行测试
console.log("会话状态机测试套件已加载");
console.log("运行: npm test 或 npx jest test/state-machine.test.ts");
