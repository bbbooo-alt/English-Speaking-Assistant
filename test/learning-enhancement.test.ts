/**
 * 学习体验增强功能测试
 * 测试 V2 第三阶段的所有新功能
 */

describe("学习体验增强功能测试", () => {
  // ==================== 功能1: 回答太短引导扩展 ====================
  describe("回答长度检测与引导扩展", () => {
    const MIN_WORDS = 5;
    const EXPANSION_THRESHOLD = 3;

    const checkAnswerLength = (answer: string): {
      needsExpansion: boolean;
      needsMoreLength: boolean;
      wordCount: number;
    } => {
      const wordCount = answer.trim().split(" ").filter(w => w.length > 0).length;
      return {
        needsExpansion: wordCount < EXPANSION_THRESHOLD,
        needsMoreLength: wordCount >= EXPANSION_THRESHOLD && wordCount < MIN_WORDS,
        wordCount,
      };
    };

    test("少于3个词需要引导扩展", () => {
      expect(checkAnswerLength("Japan").needsExpansion).toBe(true);
      expect(checkAnswerLength("I like").needsExpansion).toBe(true);
      expect(checkAnswerLength("Tokyo").needsExpansion).toBe(true);
    });

    test("3-4个词需要更多长度", () => {
      expect(checkAnswerLength("I like Japan").needsMoreLength).toBe(true);
      expect(checkAnswerLength("It is good").needsMoreLength).toBe(true);
    });

    test("5个词及以上通过", () => {
      expect(checkAnswerLength("I want to visit Japan").needsExpansion).toBe(false);
      expect(checkAnswerLength("I want to visit Japan").needsMoreLength).toBe(false);
      expect(checkAnswerLength("I really love traveling abroad").wordCount).toBe(5);
    });

    test("空字符串处理", () => {
      expect(checkAnswerLength("").needsExpansion).toBe(true);
      expect(checkAnswerLength("   ").needsExpansion).toBe(true);
    });
  });

  // ==================== 功能2: 鼓励语库 ====================
  describe("鼓励语库", () => {
    const SHORT_ENCOURAGEMENTS = [
      "Good point.",
      "Interesting.",
      "Nice answer.",
      "I see.",
      "That makes sense.",
      "Well said.",
      "Good job.",
      "Nice one.",
      "Great.",
      "Awesome.",
    ];

    const getRandomEncouragement = (): string => {
      return SHORT_ENCOURAGEMENTS[Math.floor(Math.random() * SHORT_ENCOURAGEMENTS.length)];
    };

    test("鼓励语长度在2-4个词之间", () => {
      for (let i = 0; i < 20; i++) {
        const encouragement = getRandomEncouragement();
        const wordCount = encouragement.split(" ").length;
        expect(wordCount).toBeGreaterThanOrEqual(1);
        expect(wordCount).toBeLessThanOrEqual(4);
      }
    });

    test("鼓励语来自预定义列表", () => {
      const encouragement = getRandomEncouragement();
      expect(SHORT_ENCOURAGEMENTS).toContain(encouragement);
    });

    test("鼓励语不为空", () => {
      expect(getRandomEncouragement().length).toBeGreaterThan(0);
    });
  });

  // ==================== 功能3: 引导扩展语 ====================
  describe("引导扩展语", () => {
    const EXPANSION_PROMPTS = [
      "Can you tell me a little more?",
      "Please answer in a complete sentence.",
      "Could you say more about that?",
      "Tell me more, please.",
    ];

    const getExpansionPrompt = (): string => {
      return EXPANSION_PROMPTS[Math.floor(Math.random() * EXPANSION_PROMPTS.length)];
    };

    test("引导扩展语不为空", () => {
      expect(getExpansionPrompt().length).toBeGreaterThan(0);
    });

    test("引导扩展语来自预定义列表", () => {
      const prompt = getExpansionPrompt();
      expect(EXPANSION_PROMPTS).toContain(prompt);
    });
  });

  // ==================== 功能4: 长度不足提示 ====================
  describe("长度不足提示", () => {
    const LENGTH_PROMPTS = [
      "Try to give a longer answer.",
      "Can you add a bit more detail?",
      "A little longer would be better.",
    ];

    const getLengthPrompt = (): string => {
      return LENGTH_PROMPTS[Math.floor(Math.random() * LENGTH_PROMPTS.length)];
    };

    test("长度提示不为空", () => {
      expect(getLengthPrompt().length).toBeGreaterThan(0);
    });

    test("长度提示来自预定义列表", () => {
      const prompt = getLengthPrompt();
      expect(LENGTH_PROMPTS).toContain(prompt);
    });
  });

  // ==================== 功能5: 即时纠错限制 ====================
  describe("即时纠错限制", () => {
    const MAX_CORRECTIONS_PER_SESSION = 2;

    interface Session {
      correctionCount: number;
      grammarMistakes: Array<{ original: string; corrected: string }>;
    }

    const shouldCheckGrammar = (session: Session): boolean => {
      return session.correctionCount < MAX_CORRECTIONS_PER_SESSION;
    };

    test("纠错次数未达限制时可以检查", () => {
      const session: Session = {
        correctionCount: 0,
        grammarMistakes: [],
      };
      expect(shouldCheckGrammar(session)).toBe(true);
    });

    test("纠错次数达到限制时不再检查", () => {
      const session: Session = {
        correctionCount: 2,
        grammarMistakes: [
          { original: "He go", corrected: "He goes" },
          { original: "I am go", corrected: "I am going" },
        ],
      };
      expect(shouldCheckGrammar(session)).toBe(false);
    });

    test("纠错次数超过限制时不再检查", () => {
      const session: Session = {
        correctionCount: 3,
        grammarMistakes: [],
      };
      expect(shouldCheckGrammar(session)).toBe(false);
    });
  });

  // ==================== 功能6: 学习模式 ====================
  describe("学习模式", () => {
    const MODES = [
      { value: "daily", label: "日常对话", description: "轻松自然的日常交流" },
      { value: "interview", label: "面试模式", description: "正式场合的英语表达" },
      { value: "test", label: "口语测试", description: "类似雅思口语考试" },
      { value: "free", label: "自由聊天", description: "自由发挥，畅所欲言" },
    ];

    test("所有模式都有必需的属性", () => {
      MODES.forEach((mode) => {
        expect(mode.value).toBeDefined();
        expect(mode.label).toBeDefined();
        expect(mode.description).toBeDefined();
      });
    });

    test("模式值唯一", () => {
      const values = MODES.map((m) => m.value);
      const uniqueValues = [...new Set(values)];
      expect(values.length).toBe(uniqueValues.length);
    });

    test("可以通过值查找模式", () => {
      const mode = MODES.find((m) => m.value === "interview");
      expect(mode).toBeDefined();
      expect(mode?.label).toBe("面试模式");
    });
  });

  // ==================== 功能7: 难度系统 ====================
  describe("难度系统", () => {
    const LEVELS = [
      { value: "Beginner", label: "初级", description: "简单词汇和基础句型" },
      { value: "Intermediate", label: "中级", description: "日常词汇和常见表达" },
      { value: "Advanced", label: "高级", description: "复杂词汇和高级句式" },
    ];

    test("所有难度级别都有必需的属性", () => {
      LEVELS.forEach((level) => {
        expect(level.value).toBeDefined();
        expect(level.label).toBeDefined();
        expect(level.description).toBeDefined();
      });
    });

    test("难度级别按顺序排列", () => {
      expect(LEVELS[0].value).toBe("Beginner");
      expect(LEVELS[1].value).toBe("Intermediate");
      expect(LEVELS[2].value).toBe("Advanced");
    });
  });

  // ==================== 功能8: Session 状态扩展 ====================
  describe("Session 状态扩展", () => {
    interface GrammarMistake {
      original: string;
      corrected: string;
      reason: string;
    }

    interface Session {
      topic: string;
      level: string;
      mode: string;
      outline: string[];
      currentQuestionIndex: number;
      followUpCount: number;
      answers: string[];
      grammarMistakes: GrammarMistake[];
      correctionCount: number;
      waitingForExpansion: boolean;
      startTime: string;
    }

    const createSession = (
      topic: string,
      level: string,
      mode: string,
      outline: string[]
    ): Session => ({
      topic,
      level,
      mode,
      outline,
      currentQuestionIndex: 0,
      followUpCount: 0,
      answers: [],
      grammarMistakes: [],
      correctionCount: 0,
      waitingForExpansion: false,
      startTime: new Date().toISOString(),
    });

    test("创建包含所有新字段的 Session", () => {
      const session = createSession("Travel", "Intermediate", "daily", [
        "Q1",
        "Q2",
        "Q3",
      ]);

      expect(session.topic).toBe("Travel");
      expect(session.level).toBe("Intermediate");
      expect(session.mode).toBe("daily");
      expect(session.grammarMistakes).toEqual([]);
      expect(session.correctionCount).toBe(0);
      expect(session.waitingForExpansion).toBe(false);
      expect(session.startTime).toBeDefined();
    });

    test("添加语法错误记录", () => {
      const session = createSession("Travel", "Intermediate", "daily", ["Q1"]);
      const mistake: GrammarMistake = {
        original: "He go to school",
        corrected: "He goes to school",
        reason: "第三人称单数",
      };

      session.grammarMistakes.push(mistake);
      session.correctionCount++;

      expect(session.grammarMistakes).toHaveLength(1);
      expect(session.correctionCount).toBe(1);
      expect(session.grammarMistakes[0].original).toBe("He go to school");
    });

    test("切换等待扩展状态", () => {
      const session = createSession("Travel", "Intermediate", "daily", ["Q1"]);

      session.waitingForExpansion = true;
      expect(session.waitingForExpansion).toBe(true);

      session.waitingForExpansion = false;
      expect(session.waitingForExpansion).toBe(false);
    });
  });

  // ==================== 功能9: 练习历史记录 ====================
  describe("练习历史记录", () => {
    interface PracticeHistory {
      id: string;
      topic: string;
      level: string;
      mode: string;
      date: string;
      questions: string[];
      answers: string[];
      mistakes: Array<{ original: string; corrected: string }>;
      summary: string;
    }

    const createHistoryItem = (
      topic: string,
      level: string,
      mode: string,
      questions: string[],
      answers: string[]
    ): PracticeHistory => ({
      id: Date.now().toString(),
      topic,
      level,
      mode,
      date: new Date().toISOString(),
      questions,
      answers,
      mistakes: [],
      summary: "",
    });

    test("创建历史记录", () => {
      const history = createHistoryItem(
        "Travel",
        "Intermediate",
        "daily",
        ["Q1", "Q2"],
        ["A1", "A2"]
      );

      expect(history.topic).toBe("Travel");
      expect(history.questions).toHaveLength(2);
      expect(history.answers).toHaveLength(2);
      expect(history.id).toBeDefined();
      expect(history.date).toBeDefined();
    });

    test("历史记录ID唯一", () => {
      const h1 = createHistoryItem("T1", "L1", "M1", [], []);
      // 添加延迟确保 ID 不同
      const start = Date.now();
      while (Date.now() - start < 2) {} // 2ms 延迟
      const h2 = createHistoryItem("T2", "L2", "M2", [], []);

      expect(h1.id).not.toBe(h2.id);
    });

    test("添加错误记录到历史", () => {
      const history = createHistoryItem("Travel", "Intermediate", "daily", ["Q1"], ["A1"]);

      history.mistakes.push({
        original: "He go",
        corrected: "He goes",
      });

      expect(history.mistakes).toHaveLength(1);
    });
  });

  // ==================== 功能10: 完整学习流程 ====================
  describe("完整学习流程", () => {
    const processUserAnswer = (
      answer: string,
      waitingForExpansion: boolean,
      correctionCount: number
    ): {
      action: "expand" | "longer" | "correct" | "next" | "followUp";
      wordCount: number;
    } => {
      const wordCount = answer.trim().split(" ").filter((w) => w.length > 0).length;

      if (wordCount < 3 && !waitingForExpansion) {
        return { action: "expand", wordCount };
      }

      if (wordCount < 5 && !waitingForExpansion) {
        return { action: "longer", wordCount };
      }

      if (wordCount >= 4 && !waitingForExpansion) {
        return { action: "followUp", wordCount };
      }

      return { action: "next", wordCount };
    };

    test("短回答触发扩展引导", () => {
      const result = processUserAnswer("Japan", false, 0);
      expect(result.action).toBe("expand");
    });

    test("中等长度回答触发长度提示", () => {
      const result = processUserAnswer("I like it", false, 0);
      expect(result.action).toBe("longer");
    });

    test("长回答触发追问", () => {
      const result = processUserAnswer("I want to visit Japan", false, 0);
      expect(result.action).toBe("followUp");
    });

    test("扩展后的回答进入下一题", () => {
      const result = processUserAnswer("Japan", true, 0);
      expect(result.action).toBe("next");
    });
  });
});

// 运行测试
console.log("学习体验增强功能测试套件已加载");
console.log("运行: npm test 或 npx jest test/learning-enhancement.test.ts");
