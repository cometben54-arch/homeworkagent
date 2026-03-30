"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import StepIndicator from "@/components/StepIndicator";
import {
  SUBJECTS,
  DIFFICULTIES,
  QUESTION_TYPES,
  PROVINCES,
  QUESTION_COUNTS,
  type ExamType,
  type GenerateRequest,
  type GenerateResponse,
  type GeneratedQuestion,
} from "@/lib/constants";
import {
  BookOpen,
  Download,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Eye,
} from "lucide-react";

const STEPS = [
  { label: "基本信息", description: "考试类型与地区" },
  { label: "出题设置", description: "知识点与难度" },
  { label: "生成预览", description: "查看与下载" },
];

export default function GeneratePage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pdfLoading, setPdfLoading] = useState<string | null>(null);

  // Form state
  const [examType, setExamType] = useState<ExamType>("中考");
  const [subject, setSubject] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [knowledgePoints, setKnowledgePoints] = useState("");
  const [teachingProgress, setTeachingProgress] = useState("");
  const [keyDifficulties, setKeyDifficulties] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionTypes, setQuestionTypes] = useState<string[]>(["choice"]);
  const [questionCount, setQuestionCount] = useState(10);

  // Result
  const [result, setResult] = useState<GenerateResponse | null>(null);

  const subjectLabel = SUBJECTS[examType].find((s) => s.value === subject)?.label || subject;

  const toggleQuestionType = (value: string) => {
    setQuestionTypes((prev) =>
      prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]
    );
  };

  const canProceedStep1 = examType && subject && province;
  const canProceedStep2 = knowledgePoints.trim() && questionTypes.length > 0;

  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    const request: GenerateRequest = {
      examType,
      subject: subjectLabel,
      province,
      city,
      knowledgePoints,
      teachingProgress,
      keyDifficulties,
      difficulty,
      questionTypes,
      questionCount,
    };

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "生成失败");
      }

      const data: GenerateResponse = await res.json();
      setResult(data);
      setSuccess(`成功生成 ${data.questions.length} 道题目！`);
      setCurrentStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async (withAnswers: boolean) => {
    if (!result) return;
    const key = withAnswers ? "answers" : "questions";
    setPdfLoading(key);

    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: result, showAnswers: withAnswers }),
      });

      if (!res.ok) {
        throw new Error("PDF 生成失败");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = withAnswers
        ? `${result.title}_答案解析版.pdf`
        : `${result.title}_学生版.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF 生成失败");
    } finally {
      setPdfLoading(null);
    }
  };

  const getDifficultyColor = (q: GeneratedQuestion) => {
    switch (q.difficulty) {
      case "easy": return "bg-green-100 text-green-700";
      case "medium": return "bg-yellow-100 text-yellow-700";
      case "hard": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-center mb-2">智能出题</h1>
        <p className="text-gray-500 text-center mb-6">根据知识点和地区考纲，AI 自动生成练习题</p>

        <StepIndicator steps={STEPS} currentStep={currentStep} />

        {/* Feedback messages */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
            <button onClick={() => setError("")} className="ml-auto text-red-400 hover:text-red-600">✕</button>
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-700">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{success}</span>
            <button onClick={() => setSuccess("")} className="ml-auto text-green-400 hover:text-green-600">✕</button>
          </div>
        )}

        {/* Step 1: Basic Info */}
        {currentStep === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              基本信息
            </h2>

            {/* Exam Type */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                考试类型 <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-3">
                {(["中考", "高考"] as ExamType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => { setExamType(type); setSubject(""); }}
                    className={`px-6 py-3 rounded-lg border-2 font-medium transition-all
                      ${examType === type
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-gray-200 hover:border-gray-300 text-gray-600"
                      }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                科目 <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {SUBJECTS[examType].map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setSubject(s.value)}
                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition-all
                      ${subject === s.value
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-gray-200 hover:border-gray-300 text-gray-600"
                      }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Province & City */}
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  省份 <span className="text-red-500">*</span>
                </label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">请选择省份</option>
                  {PROVINCES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  城市（可选）
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="如：成都、杭州"
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                disabled={!canProceedStep1}
                onClick={() => setCurrentStep(1)}
                className="flex items-center gap-1 px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium
                  disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
              >
                下一步
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Question Settings */}
        {currentStep === 1 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              出题设置
            </h2>

            {/* Knowledge Points */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                知识点 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={knowledgePoints}
                onChange={(e) => setKnowledgePoints(e.target.value)}
                placeholder="请输入需要考查的知识点，如：一次函数的图像与性质、一次函数与正比例函数的关系..."
                rows={3}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
              <p className="text-xs text-gray-400 mt-1">可输入多个知识点，用逗号或换行分隔</p>
            </div>

            {/* Teaching Progress */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">教学进度（可选）</label>
              <input
                type="text"
                value={teachingProgress}
                onChange={(e) => setTeachingProgress(e.target.value)}
                placeholder="如：已学完第三章，正在学习第四章第一节"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Key Difficulties */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">重难点（可选）</label>
              <input
                type="text"
                value={keyDifficulties}
                onChange={(e) => setKeyDifficulties(e.target.value)}
                placeholder="如：函数图像的平移变换是重点，与不等式的结合是难点"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Difficulty */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">难度等级</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setDifficulty(d.value)}
                    className={`p-3 rounded-lg border text-left transition-all
                      ${difficulty === d.value
                        ? "border-blue-600 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                      }`}
                  >
                    <div className={`text-sm font-medium ${difficulty === d.value ? "text-blue-700" : "text-gray-700"}`}>
                      {d.label}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">{d.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Question Types */}
            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                题型 <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {QUESTION_TYPES.map((qt) => (
                  <button
                    key={qt.value}
                    onClick={() => toggleQuestionType(qt.value)}
                    className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all
                      ${questionTypes.includes(qt.value)
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-gray-200 hover:border-gray-300 text-gray-600"
                      }`}
                  >
                    {questionTypes.includes(qt.value) && "✓ "}{qt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question Count */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">题目数量</label>
              <div className="flex gap-2">
                {QUESTION_COUNTS.map((count) => (
                  <button
                    key={count}
                    onClick={() => setQuestionCount(count)}
                    className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all
                      ${questionCount === count
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-gray-200 hover:border-gray-300 text-gray-600"
                      }`}
                  >
                    {count}题
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setCurrentStep(0)}
                className="flex items-center gap-1 px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                上一步
              </button>
              <button
                disabled={!canProceedStep2 || loading}
                onClick={handleGenerate}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium
                  disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    AI 正在出题...
                  </>
                ) : (
                  <>
                    生成题目
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Preview & Download */}
        {currentStep === 2 && result && (
          <div className="space-y-6">
            {/* Download buttons */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Download className="w-5 h-5 text-blue-600" />
                下载 PDF
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  onClick={() => handleDownloadPDF(false)}
                  disabled={pdfLoading !== null}
                  className="flex items-center justify-center gap-2 p-4 border-2 border-blue-200 rounded-xl
                    hover:bg-blue-50 transition-colors disabled:opacity-50"
                >
                  {pdfLoading === "questions" ? (
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                  ) : (
                    <FileText className="w-5 h-5 text-blue-600" />
                  )}
                  <div className="text-left">
                    <div className="font-medium text-gray-900">学生版试卷</div>
                    <div className="text-xs text-gray-500">只有题目，留有答题空间</div>
                  </div>
                </button>
                <button
                  onClick={() => handleDownloadPDF(true)}
                  disabled={pdfLoading !== null}
                  className="flex items-center justify-center gap-2 p-4 border-2 border-green-200 rounded-xl
                    hover:bg-green-50 transition-colors disabled:opacity-50"
                >
                  {pdfLoading === "answers" ? (
                    <Loader2 className="w-5 h-5 animate-spin text-green-600" />
                  ) : (
                    <Eye className="w-5 h-5 text-green-600" />
                  )}
                  <div className="text-left">
                    <div className="font-medium text-gray-900">答案解析版</div>
                    <div className="text-xs text-gray-500">包含答案和详细解题过程</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Questions preview */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-1">{result.title}</h2>
              <p className="text-sm text-gray-500 mb-4">{result.subtitle}</p>

              <div className="space-y-4">
                {result.questions.map((q, i) => (
                  <div key={q.id || i} className="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-bold text-gray-700">第{i + 1}题</span>
                      <span className="text-xs px-2 py-0.5 bg-gray-100 rounded text-gray-600">{q.typeLabel}</span>
                      <span className={`text-xs px-2 py-0.5 rounded ${getDifficultyColor(q)}`}>
                        {q.difficulty === "easy" ? "基础" : q.difficulty === "medium" ? "中等" : "拔高"}
                      </span>
                      <span className="text-xs text-gray-400">【{q.knowledgePoint}】</span>
                    </div>
                    <p className="text-sm text-gray-800 mb-2">{q.question}</p>
                    {q.options && (
                      <div className="ml-4 space-y-1 mb-2">
                        {q.options.map((opt, j) => (
                          <p key={j} className="text-sm text-gray-600">{opt}</p>
                        ))}
                      </div>
                    )}
                    <details className="mt-2">
                      <summary className="text-sm text-blue-600 cursor-pointer hover:text-blue-800">
                        查看答案与解析
                      </summary>
                      <div className="mt-2 p-3 bg-blue-50 rounded-lg text-sm">
                        <p className="text-red-600 font-medium mb-1">答案：{q.answer}</p>
                        <p className="text-gray-700">解析：{q.explanation}</p>
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex justify-between">
              <button
                onClick={() => setCurrentStep(1)}
                className="flex items-center gap-1 px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                重新设置
              </button>
              <button
                onClick={() => {
                  setResult(null);
                  setCurrentStep(0);
                  setSuccess("");
                }}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                出新题目
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
