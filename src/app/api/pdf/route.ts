import { NextRequest, NextResponse } from "next/server";
import { generateQuestionHTML, generateGradeReportHTML } from "@/lib/pdf";
import type { GenerateResponse, GradingResult } from "@/lib/constants";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

// Vercel Serverless Function 最大执行时间（秒）
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    let html: string;

    if (body.gradeResult) {
      html = generateGradeReportHTML(body.gradeResult as GradingResult);
    } else if (body.data) {
      html = generateQuestionHTML(
        body.data as GenerateResponse,
        body.showAnswers === true
      );
    } else {
      return NextResponse.json({ error: "无效的请求参数" }, { status: 400 });
    }

    try {
      const executablePath = await chromium.executablePath();
      const browser = await puppeteer.launch({
        args: chromium.args,
        defaultViewport: { width: 1200, height: 800 },
        executablePath,
        headless: true,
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
    } catch (pdfErr) {
      console.warn("Puppeteer PDF failed, falling back to HTML:", pdfErr);
      // Fallback: 返回 HTML 让浏览器打印
      return new NextResponse(
        `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>打印预览</title>
<style>@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }</style>
<script>window.onload = function() { window.print(); }</script>
</head>
<body>${html}</body>
</html>`,
        {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }
  } catch (err) {
    console.error("PDF error:", err);
    const message = err instanceof Error ? err.message : "PDF 生成失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
