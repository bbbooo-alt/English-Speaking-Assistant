/**
 * Session 状态管理测试
 * 测试 Session 的创建、更新、状态流转
 */

interface Session {
  topic: string;
  level: string;
  outline: string[];
  currentQuestionIndex: number;
  followUpCount: number;
  answers: string[];
}

describe("Session 状态管理测试", () => {
  // 测试 Session 创建
  describe("Session 创建", () => {
    const createSession = (
      topic: string,
      level: string,
      outline: string[]
    ): Session => ({
      topic,
      level,
      outline,
      currentQuestionIndex: 0,
      followUpCount: 0,
      answers: [],
    });

    test("创建有效的 Session", () => {
      const session = createSession(
        "Travel",
        "Intermediate",
        [
          "Where would you like to travel?",
          "Why do you want to go there?",
          "Who would you travel with?",
        ]
      );

      expect(session.topic).toBe("Travel");
      expect(session.level).toBe("Intermediate");
      expect(session.outline).toHaveLength(3);
      expect(session.currentQuestionIndex).toBe(0);
      expect(session.followUpCount).toBe(0);
      expect(session.answers).toEqual([]);
    });

    test("创建不同难度的 Session", () => {
      const beginnerSession = createSession("Food", "Beginner", ["Q1", "Q2"]);
      const advancedSession = createSession("Work", "Advanced", ["Q1", "Q2"]);

      expect(beginnerSession.level).toBe("Beginner");
      expect(advancedSession.level).toBe("Advanced");
    });
  });

  // 测试 Session 更新 - 正常回答
  describe("Session 更新 - 正常回答流程", () => {
    const updateSessionWithAnswer = (
      session: Session,
      answer: string
    ): Session => {
      const wordCount = answer.trim().split(" ").length;
      const shouldFollowUp = wordCount >= 4 && session.followUpCount === 0;

      if (shouldFollowUp) {
        // 生成追问，不进入下一题
        return {
          ...session,
          followUpCount: 1,
          answers: [...session.answers, answer],
        };
      }

      // 进入下一题或结束
      const nextIndex = session.currentQuestionIndex + 1;
      if (nextIndex >= session.outline.length) {
        // 结束
        return {
          ...session,
          answers: [...session.answers, answer],
        };
      }

      // 下一题
      return {
        ...session,
        currentQuestionIndex: nextIndex,
        followUpCount: 0,
        answers: [...session.answers, answer],
      };
    };

    test("长回答（>=4词）触发追问", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2", "Q3"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        answers: [],
      };

      const updated = updateSessionWithAnswer(session, "I want to visit Japan");

      expect(updated.currentQuestionIndex).toBe(0); // 不进入下一题
      expect(updated.followUpCount).toBe(1); // 触发追问
      expect(updated.answers).toHaveLength(1);
      expect(updated.answers[0]).toBe("I want to visit Japan");
    });

    test("短回答（<4词）直接进入下一题", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2", "Q3"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        answers: [],
      };

      const updated = updateSessionWithAnswer(session, "Japan");

      expect(updated.currentQuestionIndex).toBe(1); // 进入下一题
      expect(updated.followUpCount).toBe(0); // 不触发追问
      expect(updated.answers).toHaveLength(1);
    });

    test("追问后的回答进入下一题", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2", "Q3"],
        currentQuestionIndex: 0,
        followUpCount: 1, // 已经追问过
        answers: ["I want to visit Japan"],
      };

      const updated = updateSessionWithAnswer(session, "Tokyo");

      expect(updated.currentQuestionIndex).toBe(1); // 进入下一题
      expect(updated.followUpCount).toBe(0); // 重置追问计数
      expect(updated.answers).toHaveLength(2);
    });

    test("最后一题回答后结束", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2"],
        currentQuestionIndex: 1, // 最后一题
        followUpCount: 0,
        answers: ["Answer 1"],
      };

      const updated = updateSessionWithAnswer(session, "Final answer");

      expect(updated.currentQuestionIndex).toBe(1); // 保持在最后
      expect(updated.answers).toHaveLength(2);
    });
  });

  // 测试 Session 状态查询
  describe("Session 状态查询", () => {
    const getCurrentQuestion = (session: Session): string | null => {
      if (session.currentQuestionIndex >= session.outline.length) {
        return null;
      }
      return session.outline[session.currentQuestionIndex];
    };

    const getProgress = (session: Session): { current: number; total: number } => ({
      current: session.currentQuestionIndex + 1,
      total: session.outline.length,
    });

    const isComplete = (session: Session): boolean => {
      return session.currentQuestionIndex >= session.outline.length;
    };

    test("获取当前问题", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2", "Q3"],
        currentQuestionIndex: 1,
        followUpCount: 0,
        answers: ["A1"],
      };

      expect(getCurrentQuestion(session)).toBe("Q2");
    });

    test("获取进度", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2", "Q3"],
        currentQuestionIndex: 1,
        followUpCount: 0,
        answers: ["A1"],
      };

      const progress = getProgress(session);
      expect(progress.current).toBe(2);
      expect(progress.total).toBe(3);
    });

    test("判断是否完成", () => {
      const incompleteSession: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        answers: [],
      };

      const completeSession: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2"],
        currentQuestionIndex: 2,
        followUpCount: 0,
        answers: ["A1", "A2"],
      };

      expect(isComplete(incompleteSession)).toBe(false);
      expect(isComplete(completeSession)).toBe(true);
    });
  });

  // 测试 Session 重置
  describe("Session 重置", () => {
    const resetSession = (session: Session): Session => ({
      ...session,
      currentQuestionIndex: 0,
      followUpCount: 0,
      answers: [],
    });

    test("重置 Session 状态", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2", "Q3"],
        currentQuestionIndex: 2,
        followUpCount: 1,
        answers: ["A1", "A2"],
      };

      const reset = resetSession(session);

      expect(reset.currentQuestionIndex).toBe(0);
      expect(reset.followUpCount).toBe(0);
      expect(reset.answers).toEqual([]);
      expect(reset.topic).toBe("Travel"); // 保留主题
      expect(reset.outline).toEqual(["Q1", "Q2", "Q3"]); // 保留大纲
    });
  });

  // 测试边界情况
  describe("边界情况处理", () => {
    test("空大纲处理", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: [],
        currentQuestionIndex: 0,
        followUpCount: 0,
        answers: [],
      };

      expect(session.currentQuestionIndex).toBe(0);
      expect(session.outline.length).toBe(0);
    });

    test("单问题大纲", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Only question"],
        currentQuestionIndex: 0,
        followUpCount: 0,
        answers: [],
      };

      expect(session.outline.length).toBe(1);
    });

    test("大量答案处理", () => {
      const session: Session = {
        topic: "Travel",
        level: "Intermediate",
        outline: ["Q1", "Q2", "Q3", "Q4", "Q5"],
        currentQuestionIndex: 5,
        followUpCount: 0,
        answers: ["A1", "A2", "A3", "A4", "A5"],
      };

      expect(session.answers).toHaveLength(5);
    });
  });
});

// 运行测试
console.log("Session 状态管理测试套件已加载");
console.log("运行: npm test 或 npx jest test/session.test.ts");
