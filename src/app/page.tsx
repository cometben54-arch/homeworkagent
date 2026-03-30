"use client";

import Navbar from "@/components/Navbar";
import Link from "next/link";
import { BookOpen, PenTool, FileText, Sparkles, ArrowRight } from "lucide-react";

const FEATURES = [
  {
    icon: BookOpen,
    title: "智能出题",
    description: "输入知识点、选择地区和难度，AI 自动生成符合当地考纲的练习题",
    href: "/generate",
    color: "bg-blue-50 text-blue-600",
    buttonColor: "bg-blue-600 hover:bg-blue-700",
  },
  {
    icon: FileText,
    title: "PDF 导出",
    description: "一键生成可打印的 PDF 试卷，同时提供带答案解析的教师版",
    href: "/generate",
    color: "bg-green-50 text-green-600",
    buttonColor: "bg-green-600 hover:bg-green-700",
  },
  {
    icon: PenTool,
    title: "拍照批改",
    description: "上传学生手写作业照片，AI 智能识别并批改，给出个性化学习建议",
    href: "/grade",
    color: "bg-purple-50 text-purple-600",
    buttonColor: "bg-purple-600 hover:bg-purple-700",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-6xl mx-auto px-4 py-20 text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm mb-6">
            <Sparkles className="w-4 h-4" />
            AI 驱动 · 精准命题 · 智能批改
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 leading-tight">
            智能作业生成与批改系统
          </h1>
          <p className="text-lg text-blue-100 max-w-2xl mx-auto mb-8">
            针对中考、高考知识点，根据省份地区考纲要求，自动生成高质量练习题。
            支持 PDF 导出打印，还能拍照批改学生手写作业。
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/generate"
              className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold px-6 py-3 rounded-lg hover:bg-blue-50 transition-colors"
            >
              开始出题
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/grade"
              className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm text-white font-semibold px-6 py-3 rounded-lg hover:bg-white/25 transition-colors"
            >
              拍照批改
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center mb-2">三步完成作业出题到批改</h2>
        <p className="text-gray-500 text-center mb-10">简单易用，每一步都有明确指引</p>

        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow"
              >
                <div className={`w-12 h-12 rounded-lg ${feature.color} flex items-center justify-center mb-4`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-500 text-sm mb-4">{feature.description}</p>
                <Link
                  href={feature.href}
                  className={`inline-flex items-center gap-1 text-sm text-white px-4 py-2 rounded-lg ${feature.buttonColor} transition-colors`}
                >
                  立即使用
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-10">使用流程</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: "1", title: "填写信息", desc: "选择考试类型、科目、地区，填入知识点和教学进度" },
              { step: "2", title: "AI 生成题目", desc: "AI 根据考纲和要求，自动生成符合地域特色的练习题" },
              { step: "3", title: "下载 PDF", desc: "导出学生版试卷和教师版解析，方便打印分发" },
              { step: "4", title: "拍照批改", desc: "学生完成后拍照上传，AI 逐题批改并给出学习建议" },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-lg font-bold mx-auto mb-3">
                  {item.step}
                </div>
                <h3 className="font-semibold mb-1">{item.title}</h3>
                <p className="text-sm text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-6 text-center text-sm text-gray-400">
        智能作业生成与批改系统 &copy; {new Date().getFullYear()} | AI 驱动教育科技
      </footer>
    </div>
  );
}
