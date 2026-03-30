import { NextRequest, NextResponse } from "next/server";
import { generateQuestions } from "@/lib/ai";
import type { GenerateRequest } from "@/lib/constants";

// Edge Runtime：Vercel Hobby 免费版无时间限制
export const runtime = "edge";

export async function POST(req: NextRequest) {
  try {
    const body: GenerateRequest = await req.json();

    if (!body.examType || !body.subject || !body.province || !body.knowledgePoints) {
      return NextResponse.json(
        { error: "请填写所有必填项（考试类型、科目、省份、知识点）" },
        { status: 400 }
      );
    }

    if (!body.questionTypes || body.questionTypes.length === 0) {
      return NextResponse.json(
        { error: "请至少选择一种题型" },
        { status: 400 }
      );
    }

    const result = await generateQuestions(body);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Generate error:", err);
    const message = err instanceof Error ? err.message : "出题失败，请重试";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
