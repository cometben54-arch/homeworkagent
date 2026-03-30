import { NextRequest, NextResponse } from "next/server";
import { gradeHomework } from "@/lib/ai";
import type { GradeRequest } from "@/lib/constants";

// Edge Runtime：Vercel Hobby 免费版无时间限制
export const runtime = "edge";

export async function POST(req: NextRequest) {
  try {
    const body: GradeRequest = await req.json();

    if (!body.images || body.images.length === 0) {
      return NextResponse.json(
        { error: "请上传至少一张作业照片" },
        { status: 400 }
      );
    }

    if (body.images.length > 3) {
      return NextResponse.json(
        { error: "免费版最多上传 3 张照片，请减少图片数量" },
        { status: 400 }
      );
    }

    const result = await gradeHomework(
      body.images,
      body.questions || [],
      body.studentName
    );
    return NextResponse.json(result);
  } catch (err) {
    console.error("Grade error:", err);
    const message = err instanceof Error ? err.message : "批改失败，请重试";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
