import { NextRequest, NextResponse } from "next/server";
import { gradeHomework } from "@/lib/ai";
import type { GradeRequest } from "@/lib/constants";

// 图片识别 + 批改需要较长时间
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body: GradeRequest = await req.json();

    if (!body.images || body.images.length === 0) {
      return NextResponse.json(
        { error: "请上传至少一张作业照片" },
        { status: 400 }
      );
    }

    if (body.images.length > 10) {
      return NextResponse.json(
        { error: "最多上传 10 张照片" },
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
