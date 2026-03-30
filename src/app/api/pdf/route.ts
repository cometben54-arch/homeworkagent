import { NextRequest, NextResponse } from "next/server";
import { generateQuestionHTML, generateGradeReportHTML } from "@/lib/pdf";
import type { GenerateResponse, GradingResult } from "@/lib/constants";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    let html: string;

    if (body.gradeResult) {
      // Generate grading report PDF
      html = generateGradeReportHTML(body.gradeResult as GradingResult);
    } else if (body.data) {
      // Generate question PDF
      html = generateQuestionHTML(
        body.data as GenerateResponse,
        body.showAnswers === true
      );
    } else {
      return NextResponse.json({ error: "无效的请求参数" }, { status: 400 });
    }

    // Try to use Puppeteer for PDF generation
    try {
      const puppeteer = await import("puppeteer");
      const browser = await puppeteer.default.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "networkidle0" });
      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: { top: "10mm", right: "10mm", bottom: "10mm", left: "10mm" },
      });
      await browser.close();

      return new NextResponse(Buffer.from(pdfBuffer), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "attachment; filename=homework.pdf",
        },
      });
    } catch {
      // Fallback: return HTML for browser printing
      return new NextResponse(
        `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>打印预览</title>
<script>window.onload = function() { window.print(); }</script>
</head>
<body>${html}</body>
</html>`,
        {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
          },
        }
      );
    }
  } catch (err) {
    console.error("PDF error:", err);
    const message = err instanceof Error ? err.message : "PDF 生成失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
