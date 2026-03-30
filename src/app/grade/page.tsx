"use client";

import { useState, useRef, useCallback } from "react";
import Navbar from "@/components/Navbar";
import StepIndicator from "@/components/StepIndicator";
import type { GeneratedQuestion, GradingResult } from "@/lib/constants";
import { compressImage } from "@/lib/compress";
import {
  Upload,
  Camera,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Trash2,
  FileText,
  Download,
  X,
  Image as ImageIcon,
} from "lucide-react";

const STEPS = [
  { label: "上传作业", description: "拍照或上传图片" },
  { label: "AI 批改", description: "智能识别批改" },
  { label: "查看报告", description: "成绩与建议" },
];

export default function GradePage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [images, setImages] = useState<string[]>([]);
  const [questionsJson, setQuestionsJson] = useState("");
  const [studentName, setStudentName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<GradingResult | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    // 逐个读取并压缩图片（适配 Vercel 10MB body 限制）
    const compressed: string[] = [];
    for (const file of imageFiles) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      });
      const small = await compressImage(dataUrl);
      compressed.push(small);
    }
    setImages((prev) => {
      const all = [...prev, ...compressed];
      if (all.length > 3) {
        setError("免费版最多上传 3 张照片");
        return all.slice(0, 3);
      }
      return all;
    });
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGrade = async () => {
    setLoading(true);
    setError("");

    let questions: GeneratedQuestion[] = [];
    if (questionsJson.trim()) {
      try {
        const parsed = JSON.parse(questionsJson);
        questions = parsed.questions || parsed;
      } catch {
        setError("题目 JSON 格式不正确，请检查");
        setLoading(false);
        return;
      }
    }

    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images,
          questions,
          studentName: studentName || "学生",
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "批改失败");
      }

      const data: GradingResult = await res.json();
      setResult(data);
      setCurrentStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "批改失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!result) return;
    setPdfLoading(true);

    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gradeResult: result }),
      });

      if (!res.ok) throw new Error("PDF 生成失败");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `批改报告_${result.studentName}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF 生成失败");
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-center mb-2">作业批改</h1>
        <p className="text-gray-500 text-center mb-6">上传学生手写作业照片，AI 智能批改并给出学习建议</p>

        <StepIndicator steps={STEPS} currentStep={currentStep} />

        {/* Error */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
            <button onClick={() => setError("")} className="ml-auto text-red-400 hover:text-red-600">✕</button>
          </div>
        )}

        {/* Step 1: Upload */}
        {currentStep === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-600" />
              上传作业照片
            </h2>

            {/* Student name */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">学生姓名（可选）</label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="输入学生姓名"
                className="w-full max-w-xs px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors mb-4
                ${dragOver
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
                }`}
            >
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <p className="text-sm font-medium text-gray-700 mb-1">
                点击上传或拖拽照片到这里
              </p>
              <p className="text-xs text-gray-400">支持 JPG、PNG 格式，可上传多张</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Image previews */}
            {images.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-gray-700">
                    已上传 {images.length} 张照片
                  </p>
                  <button
                    onClick={() => setImages([])}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    清空全部
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {images.map((img, i) => (
                    <div key={i} className="relative group aspect-[3/4] rounded-lg overflow-hidden border border-gray-200">
                      <img src={img} alt={`作业照片 ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        onClick={(e) => { e.stopPropagation(); removeImage(i); }}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center
                          opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs text-center py-0.5">
                        第{i + 1}页
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional: paste questions JSON */}
            <details className="mb-4">
              <summary className="text-sm text-blue-600 cursor-pointer hover:text-blue-800 mb-2">
                可选：粘贴题目信息（提升批改精确度）
              </summary>
              <div className="mt-2">
                <textarea
                  value={questionsJson}
                  onChange={(e) => setQuestionsJson(e.target.value)}
                  placeholder='粘贴由"智能出题"模块生成的题目 JSON 数据，可以让 AI 更精确地对照标准答案批改'
                  rows={4}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </details>

            <div className="flex justify-end">
              <button
                disabled={images.length === 0 || loading}
                onClick={() => { setCurrentStep(1); handleGrade(); }}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium
                  disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    正在批改...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    开始批改
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Loading */}
        {currentStep === 1 && loading && (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">AI 正在批改作业...</h2>
            <p className="text-sm text-gray-500">正在识别手写内容并逐题评分，请稍候</p>
            <div className="mt-6 max-w-xs mx-auto">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full animate-pulse" style={{ width: "60%" }} />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Results */}
        {currentStep === 2 && result && (
          <div className="space-y-6">
            {/* Score summary */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">批改结果</h2>
                <button
                  onClick={handleDownloadReport}
                  disabled={pdfLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium
                    hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  {pdfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  下载批改报告 PDF
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 rounded-xl p-4 text-center">
                  <div className="text-3xl font-bold text-blue-700">{result.totalScore}</div>
                  <div className="text-sm text-gray-500">得分</div>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <div className="text-3xl font-bold text-gray-700">{result.maxScore}</div>
                  <div className="text-sm text-gray-500">满分</div>
                </div>
                <div className={`rounded-xl p-4 text-center ${
                  result.percentage >= 80 ? "bg-green-50" : result.percentage >= 60 ? "bg-yellow-50" : "bg-red-50"
                }`}>
                  <div className={`text-3xl font-bold ${
                    result.percentage >= 80 ? "text-green-700" : result.percentage >= 60 ? "text-yellow-700" : "text-red-700"
                  }`}>
                    {result.percentage}%
                  </div>
                  <div className="text-sm text-gray-500">正确率</div>
                </div>
              </div>

              {/* Per-question details */}
              <h3 className="font-semibold mb-3">逐题详情</h3>
              <div className="space-y-3">
                {result.details.map((d) => (
                  <div
                    key={d.questionId}
                    className={`p-4 rounded-lg border ${
                      d.isCorrect ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">
                        第{d.questionId}题
                        {d.isCorrect ? (
                          <span className="ml-2 text-green-600">✓ 正确</span>
                        ) : (
                          <span className="ml-2 text-red-600">✗ 错误</span>
                        )}
                      </span>
                      <span className="text-sm font-bold">
                        {d.score}/{d.maxScore}分
                      </span>
                    </div>
                    <div className="text-sm text-gray-600">
                      <span>学生答案：{d.studentAnswer}</span>
                      {!d.isCorrect && (
                        <span className="ml-4 text-green-700">正确答案：{d.correctAnswer}</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{d.feedback}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Overall feedback */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-semibold mb-3">总体评价</h3>
              <p className="text-sm text-gray-700 mb-4">{result.overallFeedback}</p>

              {result.weakPoints.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-red-600 mb-2">⚠ 薄弱知识点</h4>
                  <ul className="space-y-1">
                    {result.weakPoints.map((w, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-red-400 mt-0.5">•</span>
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.studySuggestions.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-blue-600 mb-2">💡 学习建议</h4>
                  <ul className="space-y-1">
                    {result.studySuggestions.map((s, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-blue-400 mt-0.5">•</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-between">
              <button
                onClick={() => {
                  setCurrentStep(0);
                  setResult(null);
                  setImages([]);
                }}
                className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              >
                批改新作业
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
