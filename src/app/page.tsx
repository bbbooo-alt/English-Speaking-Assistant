"use client";

import { useState, useRef, useEffect, useCallback } from "react";

// ==================== 配置常量 ====================
const MIN_WORDS = 5; // 最低回答词数要求
const MAX_CORRECTIONS_PER_SESSION = 2; // 每主题最多纠错次数

// ==================== 主题和难度 ====================
const TOPICS = [
  "Travel",
  "Food",
  "Hobbies",
  "Work",
  "Family",
  "Movies",
  "Music",
  "Sports",
];

const LEVELS = [
  { value: "Beginner", label: "初级", description: "简单词汇和基础句型" },
  { value: "Intermediate", label: "中级", description: "日常词汇和常见表达" },
  { value: "Advanced", label: "高级", description: "复杂词汇和高级句式" },
];

const MODES = [
  { value: "daily", label: "日常对话", description: "轻松自然的日常交流" },
  { value: "interview", label: "面试模式", description: "正式场合的英语表达" },
  { value: "test", label: "口语测试", description: "类似雅思口语考试" },
  { value: "free", label: "自由聊天", description: "自由发挥，畅所欲言" },
];

// ==================== 鼓励语库 (2-4词) ====================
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

// ==================== 引导扩展语 ====================
const EXPANSION_PROMPTS = [
  "Can you tell me a little more?",
  "Please answer in a complete sentence.",
  "Could you say more about that?",
  "Tell me more, please.",
];

// ==================== 长度不足提示 ====================
const LENGTH_PROMPTS = [
  "Try to give a longer answer.",
  "Can you add a bit more detail?",
  "A little longer would be better.",
];

// ==================== 聊天状态机 ====================
type ChatState = "MAIN_QUESTION" | "FOLLOW_UP" | "FINISHED";

// ==================== 类型定义 ====================
interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  isFollowUp?: boolean;
  isCorrection?: boolean;
  isExample?: boolean;
}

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
  state: ChatState;
  answers: string[];
  grammarMistakes: GrammarMistake[];
  correctionCount: number;
  waitingForExpansion: boolean;
  startTime: string;
}

interface PracticeHistory {
  id: string;
  topic: string;
  level: string;
  mode: string;
  date: string;
  questions: string[];
  answers: string[];
  mistakes: GrammarMistake[];
  summary: string;
}

// 语音识别类型声明
interface SpeechRecognitionEvent {
  results: {
    [key: number]: {
      [key: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

// ==================== 主组件 ====================
export default function Home() {
  const [step, setStep] = useState<"select" | "chat" | "evaluate">("select");
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [evaluation, setEvaluation] = useState<any>(null);
  const [showExample, setShowExample] = useState(false);
  const [exampleAnswer, setExampleAnswer] = useState("");
  
  // 选择状态
  const [selectedTopic, setSelectedTopic] = useState<string>("");
  const [selectedLevel, setSelectedLevel] = useState<string>("Intermediate");
  const [selectedMode, setSelectedMode] = useState<string>("daily");
  
  // 语音识别状态
  const [isRecording, setIsRecording] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(true);
  
  // 练习历史
  const [practiceHistory, setPracticeHistory] = useState<PracticeHistory[]>([]);
  
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // 加载练习历史
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("practiceHistory");
      if (saved) {
        setPracticeHistory(JSON.parse(saved));
      }
      
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setRecognitionSupported(false);
      }
    }
  }, []);

  // 自动滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 初始化语音识别
  const initRecognition = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const text = event.results[0][0].transcript;
      setInput(text);
      setIsRecording(false);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error("语音识别错误:", event.error);
      setIsRecording(false);
      
      const errorMessages: Record<string, string> = {
        "network": "网络错误，请检查网络连接后重试",
        "not-allowed": "请允许使用麦克风权限",
        "no-speech": "没有检测到语音，请重试",
        "aborted": "录音已取消",
        "audio-capture": "无法访问麦克风，请检查设备",
        "service-not-allowed": "语音识别服务不可用"
      };
      
      const message = errorMessages[event.error] || `语音识别出错: ${event.error}`;
      alert(message);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    return recognition;
  }, []);

  // 切换录音状态
  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      const recognition = initRecognition();
      if (recognition) {
        recognitionRef.current = recognition;
        recognition.start();
        setIsRecording(true);
      }
    }
  };

  // 获取随机鼓励语
  const getEncouragement = () => {
    return SHORT_ENCOURAGEMENTS[Math.floor(Math.random() * SHORT_ENCOURAGEMENTS.length)];
  };

  // 获取随机引导扩展语
  const getExpansionPrompt = () => {
    return EXPANSION_PROMPTS[Math.floor(Math.random() * EXPANSION_PROMPTS.length)];
  };

  // 获取随机长度提示
  const getLengthPrompt = () => {
    return LENGTH_PROMPTS[Math.floor(Math.random() * LENGTH_PROMPTS.length)];
  };

  // 生成示范回答
  const generateExample = async () => {
    if (!session) return;
    
    setLoading(true);
    try {
      const currentQuestion = session.outline[session.currentQuestionIndex];
      const res = await fetch("/api/example", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: session.topic,
          question: currentQuestion,
          level: session.level,
        }),
      });
      const data = await res.json();
      if (data.example) {
        setExampleAnswer(data.example);
        setShowExample(true);
      }
    } catch (error) {
      console.error("生成示范回答失败:", error);
    } finally {
      setLoading(false);
    }
  };

  // 检查语法错误
  const checkGrammar = async (text: string): Promise<GrammarMistake | null> => {
    if (!session || session.correctionCount >= MAX_CORRECTIONS_PER_SESSION) {
      return null;
    }

    try {
      const res = await fetch("/api/check-grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (data.mistake) {
        return data.mistake;
      }
    } catch (error) {
      console.error("语法检查失败:", error);
    }
    return null;
  };

  // 生成追问
  const generateFollowUp = async (
    topic: string,
    currentQuestion: string,
    userAnswer: string,
    level: string
  ): Promise<string | null> => {
    try {
      const res = await fetch("/api/follow-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          currentQuestion,
          userAnswer,
          level,
        }),
      });
      const data = await res.json();
      return data.followUpQuestion || null;
    } catch (error) {
      console.error("生成追问失败:", error);
      return null;
    }
  };

  // 开始练习
  const handleStartPractice = async () => {
    if (!selectedTopic) {
      alert("请选择一个主题");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/generate-outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          topic: selectedTopic, 
          level: selectedLevel,
          mode: selectedMode,
        }),
      });
      const data = await res.json();
      
      if (data.questions && data.questions.length > 0) {
        const newSession: Session = {
          topic: selectedTopic,
          level: selectedLevel,
          mode: selectedMode,
          outline: data.questions,
          currentQuestionIndex: 0,
          followUpCount: 0,
          state: "MAIN_QUESTION",
          answers: [],
          grammarMistakes: [],
          correctionCount: 0,
          waitingForExpansion: false,
          startTime: new Date().toISOString(),
        };
        
        setSession(newSession);
        setMessages([{ role: "assistant", content: data.questions[0] }]);
        setStep("chat");
      }
    } catch (error) {
      alert("生成问题失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  // 发送消息（核心逻辑）
  const sendMessage = async (text: string) => {
    if (!text.trim() || !session) return;

    const wordCount = text.trim().split(" ").length;
    const userMessage: Message = { role: "user", content: text };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setShowExample(false);

    // 检查是否需要引导扩展（回答太短 < 3词）
    if (wordCount < 3 && !session.waitingForExpansion) {
      setTimeout(() => {
        setMessages(prev => [
          ...prev,
          { role: "assistant", content: getExpansionPrompt() }
        ]);
        setSession({ ...session, waitingForExpansion: true });
      }, 500);
      return;
    }

    // 检查是否满足最低词数要求（< 5词）
    if (wordCount < MIN_WORDS && !session.waitingForExpansion) {
      setTimeout(() => {
        setMessages(prev => [
          ...prev,
          { role: "assistant", content: getLengthPrompt() }
        ]);
        setSession({ ...session, waitingForExpansion: true });
      }, 500);
      return;
    }

    // 保存答案
    const newAnswers = [...session.answers, text];
    let newMistakes = [...session.grammarMistakes];
    let newCorrectionCount = session.correctionCount;

    // 检查语法错误（限制次数）
    if (session.correctionCount < MAX_CORRECTIONS_PER_SESSION) {
      const mistake = await checkGrammar(text);
      if (mistake) {
        newMistakes.push(mistake);
        newCorrectionCount++;
        
        // 显示纠错
        setMessages(prev => [
          ...prev,
          { 
            role: "system", 
            content: `Correction: "${mistake.original}" → "${mistake.corrected}"`,
            isCorrection: true 
          }
        ]);
      }
    }

    // 重置等待扩展状态
    const updatedSession = {
      ...session,
      waitingForExpansion: false,
      answers: newAnswers,
      grammarMistakes: newMistakes,
      correctionCount: newCorrectionCount,
    };

    // ==================== 状态机流转 ====================
    // 当前在主问题状态
    if (session.state === "MAIN_QUESTION") {
      // 判断是否需要追问（≥4词且未追问过）
      const shouldFollowUp = wordCount >= 4 && session.followUpCount === 0;

      if (shouldFollowUp) {
        setLoading(true);
        const followUpQuestion = await generateFollowUp(
          session.topic,
          session.outline[session.currentQuestionIndex],
          text,
          session.level
        );
        setLoading(false);

        if (followUpQuestion) {
          setTimeout(() => {
            setMessages(prev => [
              ...prev,
              { role: "assistant", content: followUpQuestion, isFollowUp: true }
            ]);
            // 状态流转：MAIN_QUESTION -> FOLLOW_UP
            setSession({
              ...updatedSession,
              state: "FOLLOW_UP",
              followUpCount: 1,
            });
          }, 500);
          return;
        }
      }

      // 不追问，直接进入下一题
      await moveToNextQuestion(updatedSession, newMessages);
      return;
    }

    // 当前在追问状态
    if (session.state === "FOLLOW_UP") {
      // 追问后直接进入下一题
      await moveToNextQuestion(updatedSession, newMessages);
      return;
    }
  };

  // 进入下一题或结束
  const moveToNextQuestion = async (currentSession: Session, chatMessages: Message[]) => {
    const nextIndex = currentSession.currentQuestionIndex + 1;

    if (nextIndex >= currentSession.outline.length) {
      // 状态流转：-> FINISHED
      const finishedSession = { ...currentSession, state: "FINISHED" as ChatState };
      setFinished(true);
      setSession(finishedSession);
      setTimeout(() => {
        handleEvaluate(chatMessages, finishedSession);
      }, 500);
    } else {
      setTimeout(() => {
        const encouragement = getEncouragement();
        const nextQuestion = currentSession.outline[nextIndex];

        setMessages(prev => [
          ...prev,
          {
            role: "assistant",
            content: `${encouragement} ${nextQuestion}`
          }
        ]);
        // 状态流转：-> MAIN_QUESTION (下一题)
        setSession({
          ...currentSession,
          state: "MAIN_QUESTION",
          currentQuestionIndex: nextIndex,
          followUpCount: 0,
        });
      }, 500);
    }
  };

  // 生成教学型评价
  const handleEvaluate = async (chatMessages: Message[], currentSession: Session) => {
    setLoading(true);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          messages: chatMessages,
          session: currentSession,
        }),
      });
      const data = await res.json();
      
      if (data.evaluation) {
        setEvaluation(data.evaluation);
        setStep("evaluate");
        
        // 保存到历史记录
        const historyItem: PracticeHistory = {
          id: Date.now().toString(),
          topic: currentSession.topic,
          level: currentSession.level,
          mode: currentSession.mode,
          date: new Date().toISOString(),
          questions: currentSession.outline,
          answers: currentSession.answers,
          mistakes: currentSession.grammarMistakes,
          summary: data.evaluation.summary || "",
        };
        
        const newHistory = [historyItem, ...practiceHistory].slice(0, 50); // 最多保存50条
        setPracticeHistory(newHistory);
        localStorage.setItem("practiceHistory", JSON.stringify(newHistory));
      }
    } catch (error) {
      alert("评价失败，请重试");
    } finally {
      setLoading(false);
      setFinished(false);
    }
  };

  const handleRestart = () => {
    setStep("select");
    setSession(null);
    setMessages([]);
    setEvaluation(null);
    setFinished(false);
    setInput("");
    setIsRecording(false);
    setShowExample(false);
    setExampleAnswer("");
    setSelectedTopic("");
    setSelectedLevel("Intermediate");
    setSelectedMode("daily");
  };

  // 主题选择页面
  if (step === "select") {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full">
          <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
            英语口语助手
          </h1>
          <p className="text-center text-gray-600 mb-8">
            选择模式、难度和主题开始练习
          </p>
          
          {/* 学习模式选择 */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">选择模式</h3>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => setSelectedMode(mode.value)}
                  className={`p-3 rounded-xl border-2 transition-all text-left ${
                    selectedMode === mode.value
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:border-blue-300"
                  }`}
                >
                  <div className="font-semibold text-sm">{mode.label}</div>
                  <div className="text-xs text-gray-500 mt-1">{mode.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 难度选择 */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">选择难度</h3>
            <div className="flex gap-2">
              {LEVELS.map((level) => (
                <button
                  key={level.value}
                  onClick={() => setSelectedLevel(level.value)}
                  className={`flex-1 p-3 rounded-xl border-2 transition-all ${
                    selectedLevel === level.value
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:border-blue-300"
                  }`}
                >
                  <div className="font-semibold">{level.label}</div>
                  <div className="text-xs text-gray-500 mt-1">{level.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 主题选择 */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">选择主题</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {TOPICS.map((topic) => (
                <button
                  key={topic}
                  onClick={() => setSelectedTopic(topic)}
                  className={`p-4 rounded-xl font-semibold transition-all ${
                    selectedTopic === topic
                      ? "bg-blue-500 text-white shadow-lg"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* 开始按钮 */}
          <button
            onClick={handleStartPractice}
            disabled={!selectedTopic || loading}
            className="w-full p-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                正在生成问题...
              </span>
            ) : (
              "开始练习"
            )}
          </button>

          {/* 练习历史 */}
          {practiceHistory.length > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">练习历史</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {practiceHistory.slice(0, 5).map((item) => (
                  <div key={item.id} className="p-3 bg-gray-50 rounded-lg text-sm">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{item.topic}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(item.date).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {item.level} · {MODES.find(m => m.value === item.mode)?.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // 聊天页面
  if (step === "chat" && session) {
    const currentQuestion = session.outline[session.currentQuestionIndex];
    
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-6 max-w-2xl w-full h-[80vh] flex flex-col">
          {/* 头部 */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {session.topic} ({session.level})
              </h2>
              <p className="text-sm text-gray-500">
                问题 {session.currentQuestionIndex + 1}/{session.outline.length}
                {session.followUpCount > 0 && " - 追问"}
                {session.waitingForExpansion && " - 请扩展回答"}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={generateExample}
                disabled={loading}
                className="px-3 py-2 text-sm bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors disabled:opacity-50"
              >
                Show Example
              </button>
              <button
                onClick={handleRestart}
                className="text-sm text-gray-500 hover:text-gray-700 px-3 py-2"
              >
                重新开始
              </button>
            </div>
          </div>

          {/* 示范回答 */}
          {showExample && exampleAnswer && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
              <div className="text-xs text-yellow-700 font-semibold mb-1">Example:</div>
              <div className="text-sm text-gray-700">{exampleAnswer}</div>
            </div>
          )}

          {/* 消息列表 */}
          <div className="flex-1 overflow-y-auto space-y-4 mb-4 p-4 bg-gray-50 rounded-xl">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : 
                  msg.role === "system" ? "justify-center" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] p-4 rounded-2xl ${
                    msg.role === "user"
                      ? "bg-blue-500 text-white rounded-br-none"
                      : msg.role === "system"
                      ? "bg-orange-100 border border-orange-200 text-orange-800 text-sm"
                      : msg.isFollowUp
                      ? "bg-indigo-100 border border-indigo-200 text-indigo-800 rounded-bl-none shadow-sm"
                      : "bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            
            {finished && (
              <div className="flex justify-center">
                <div className="flex items-center gap-2 text-gray-500 text-sm">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>
                  正在生成评价...
                </div>
              </div>
            )}
            
            <div ref={bottomRef} />
          </div>

          {/* 输入区域 */}
          {!finished && (
            <div className="flex gap-2">
              {recognitionSupported && (
                <button
                  onClick={toggleRecording}
                  className={`px-4 py-4 rounded-xl font-semibold transition-all ${
                    isRecording
                      ? "bg-red-500 text-white animate-pulse"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                  title={isRecording ? "点击停止录音" : "点击开始录音"}
                >
                  {isRecording ? (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>
                    </svg>
                  ) : (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                  )}
                </button>
              )}
              
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
                placeholder={isRecording ? "正在录音..." : "输入你的回答..."}
                disabled={finished || isRecording}
                className="flex-1 p-4 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || finished || isRecording}
                className="px-6 py-4 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                发送
              </button>
            </div>
          )}
          
          {!recognitionSupported && (
            <p className="text-xs text-gray-400 mt-2 text-center">
              您的浏览器不支持语音识别功能
            </p>
          )}
        </div>
      </main>
    );
  }

  // 评价页面
  if (step === "evaluate" && evaluation) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-8">
            练习完成
          </h2>

          {/* Today's Summary */}
          {evaluation.summary && (
            <div className="mb-8 p-6 bg-blue-50 rounded-xl">
              <h3 className="font-bold text-blue-800 mb-4 text-lg">Today's Summary</h3>
              <div className="space-y-2 text-gray-700 whitespace-pre-line">
                {evaluation.summary}
              </div>
            </div>
          )}

          {/* 评分卡片 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="text-center p-4 bg-blue-50 rounded-xl">
              <div className="text-3xl font-bold text-blue-600">{evaluation.fluency}</div>
              <div className="text-sm text-gray-600 mt-1">流利度</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-xl">
              <div className="text-3xl font-bold text-green-600">{evaluation.vocabulary}</div>
              <div className="text-sm text-gray-600 mt-1">词汇量</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-xl">
              <div className="text-3xl font-bold text-purple-600">{evaluation.grammar}</div>
              <div className="text-sm text-gray-600 mt-1">语法</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-xl">
              <div className="text-3xl font-bold text-orange-600">{evaluation.sentenceVariety}</div>
              <div className="text-sm text-gray-600 mt-1">句式多样性</div>
            </div>
          </div>

          {/* 评价详情 */}
          <div className="space-y-6">
            {evaluation.correctedSentences && evaluation.correctedSentences.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <h3 className="font-bold text-yellow-800 mb-3">错误纠正</h3>
                <div className="space-y-3">
                  {evaluation.correctedSentences.map((item: any, i: number) => (
                    <div key={i} className="bg-white rounded-lg p-3 shadow-sm">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-red-500 line-through text-sm">{item.original}</span>
                        <span className="text-gray-400">→</span>
                        <span className="text-green-600 font-medium text-sm">{item.corrected}</span>
                      </div>
                      <p className="text-xs text-gray-500">{item.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {evaluation.strengths && evaluation.strengths.length > 0 && (
              <div>
                <h3 className="font-bold text-green-700 mb-2">优点</h3>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  {evaluation.strengths.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            {evaluation.suggestions && evaluation.suggestions.length > 0 && (
              <div>
                <h3 className="font-bold text-blue-700 mb-2">建议</h3>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  {evaluation.suggestions.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}

            {evaluation.newExpressions && evaluation.newExpressions.length > 0 && (
              <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4">
                <h3 className="font-bold text-indigo-800 mb-2">New Expressions</h3>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  {evaluation.newExpressions.map((expr: string, i: number) => (
                    <li key={i}>{expr}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button
            onClick={handleRestart}
            className="w-full mt-8 p-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all"
          >
            再练一次
          </button>
        </div>
      </main>
    );
  }

  return null;
}
