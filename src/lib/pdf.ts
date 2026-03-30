import type { GenerateResponse, GradingResult } from "./constants";

export function generateQuestionHTML(data: GenerateResponse, showAnswers: boolean): string {
  const questionsHTML = data.questions
    .map((q, i) => {
      let questionBody = `
        <div class="question">
          <div class="question-header">
            <span class="question-number">第${i + 1}题</span>
            <span class="question-type">${q.typeLabel}</span>
            <span class="question-difficulty difficulty-${q.difficulty}">
              ${q.difficulty === "easy" ? "基础" : q.difficulty === "medium" ? "中等" : "拔高"}
            </span>
            <span class="knowledge-point">【${q.knowledgePoint}】</span>
          </div>
          <div class="question-content">${q.question}</div>`;

      if (q.options && q.options.length > 0) {
        questionBody += `<div class="options">`;
        for (const opt of q.options) {
          questionBody += `<div class="option">${opt}</div>`;
        }
        questionBody += `</div>`;
      }

      if (!showAnswers && q.type !== "choice") {
        questionBody += `<div class="answer-space"></div>`;
      }

      if (showAnswers) {
        questionBody += `
          <div class="answer-section">
            <div class="answer"><strong>答案：</strong>${q.answer}</div>
            <div class="explanation"><strong>解析：</strong>${q.explanation}</div>
          </div>`;
      }

      questionBody += `</div>`;
      return questionBody;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: "SimSun", "宋体", serif;
    font-size: 14px;
    line-height: 1.8;
    color: #000;
    padding: 40px 50px;
  }
  .header {
    text-align: center;
    margin-bottom: 30px;
    border-bottom: 2px solid #000;
    padding-bottom: 15px;
  }
  .header h1 {
    font-size: 22px;
    font-weight: bold;
    margin-bottom: 5px;
  }
  .header .subtitle {
    font-size: 14px;
    color: #333;
  }
  .header .info-row {
    display: flex;
    justify-content: space-between;
    margin-top: 10px;
    font-size: 13px;
  }
  .info-row span {
    border-bottom: 1px solid #000;
    min-width: 120px;
    display: inline-block;
    margin-left: 5px;
  }
  .question {
    margin-bottom: 25px;
    page-break-inside: avoid;
  }
  .question-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .question-number {
    font-weight: bold;
    font-size: 15px;
  }
  .question-type {
    background: #f0f0f0;
    padding: 1px 8px;
    border-radius: 3px;
    font-size: 12px;
  }
  .question-difficulty {
    padding: 1px 8px;
    border-radius: 3px;
    font-size: 12px;
    color: #fff;
  }
  .difficulty-easy { background: #16a34a; }
  .difficulty-medium { background: #f59e0b; color: #000; }
  .difficulty-hard { background: #dc2626; }
  .knowledge-point {
    font-size: 12px;
    color: #666;
  }
  .question-content {
    font-size: 14px;
    margin-bottom: 10px;
    text-indent: 0;
  }
  .options {
    margin-left: 20px;
    margin-bottom: 10px;
  }
  .option {
    margin-bottom: 5px;
  }
  .answer-space {
    border: 1px dashed #ccc;
    min-height: 80px;
    margin: 10px 0;
    border-radius: 4px;
  }
  .answer-section {
    background: #f8f9fa;
    border-left: 3px solid #2563eb;
    padding: 10px 15px;
    margin-top: 10px;
  }
  .answer {
    color: #dc2626;
    margin-bottom: 5px;
    font-size: 13px;
  }
  .explanation {
    color: #333;
    font-size: 13px;
  }
  .footer {
    text-align: center;
    margin-top: 30px;
    font-size: 12px;
    color: #999;
    border-top: 1px solid #ddd;
    padding-top: 10px;
  }
  ${showAnswers ? ".badge { display: inline-block; background: #dc2626; color: #fff; padding: 2px 10px; border-radius: 4px; font-size: 13px; margin-left: 10px; }" : ""}
</style>
</head>
<body>
  <div class="header">
    <h1>${data.title}${showAnswers ? '<span class="badge">答案解析版</span>' : ""}</h1>
    <div class="subtitle">${data.subtitle}</div>
    ${!showAnswers ? `<div class="info-row">
      <div>姓名：<span></span></div>
      <div>班级：<span></span></div>
      <div>日期：<span></span></div>
      <div>得分：<span></span></div>
    </div>` : ""}
  </div>
  ${questionsHTML}
  <div class="footer">
    本试卷由 AI 智能出题系统生成 | 仅供教学使用
  </div>
</body>
</html>`;
}

export function generateGradeReportHTML(result: GradingResult): string {
  const detailsHTML = result.details
    .map(
      (d) => `
    <tr class="${d.isCorrect ? "correct" : "incorrect"}">
      <td>第${d.questionId}题</td>
      <td>${d.studentAnswer}</td>
      <td>${d.correctAnswer}</td>
      <td>${d.score}/${d.maxScore}</td>
      <td>${d.feedback}</td>
    </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
    font-size: 14px;
    line-height: 1.6;
    color: #1e293b;
    padding: 40px 50px;
  }
  h1 { text-align: center; font-size: 22px; margin-bottom: 5px; }
  .subtitle { text-align: center; color: #64748b; margin-bottom: 25px; }
  .score-card {
    display: flex;
    justify-content: center;
    gap: 30px;
    margin-bottom: 30px;
  }
  .score-item {
    text-align: center;
    padding: 15px 25px;
    border-radius: 10px;
    background: #f1f5f9;
  }
  .score-item .value {
    font-size: 32px;
    font-weight: bold;
    color: #2563eb;
  }
  .score-item .label {
    font-size: 13px;
    color: #64748b;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 25px;
  }
  th, td {
    border: 1px solid #e2e8f0;
    padding: 8px 12px;
    text-align: left;
    font-size: 13px;
  }
  th { background: #f8fafc; font-weight: 600; }
  .correct { background: #f0fdf4; }
  .incorrect { background: #fef2f2; }
  .section { margin-bottom: 20px; }
  .section h2 {
    font-size: 16px;
    margin-bottom: 10px;
    padding-bottom: 5px;
    border-bottom: 2px solid #2563eb;
  }
  .suggestion-list { list-style: none; }
  .suggestion-list li {
    padding: 8px 0;
    padding-left: 20px;
    position: relative;
  }
  .suggestion-list li::before {
    content: "💡";
    position: absolute;
    left: 0;
  }
  .weak-list li::before {
    content: "⚠️";
  }
</style>
</head>
<body>
  <h1>作业批改报告</h1>
  <div class="subtitle">${result.studentName} | 批改时间：${new Date().toLocaleDateString("zh-CN")}</div>

  <div class="score-card">
    <div class="score-item">
      <div class="value">${result.totalScore}</div>
      <div class="label">得分</div>
    </div>
    <div class="score-item">
      <div class="value">${result.maxScore}</div>
      <div class="label">满分</div>
    </div>
    <div class="score-item">
      <div class="value">${result.percentage}%</div>
      <div class="label">正确率</div>
    </div>
  </div>

  <div class="section">
    <h2>逐题批改详情</h2>
    <table>
      <thead>
        <tr>
          <th>题号</th>
          <th>学生答案</th>
          <th>标准答案</th>
          <th>得分</th>
          <th>评语</th>
        </tr>
      </thead>
      <tbody>${detailsHTML}</tbody>
    </table>
  </div>

  <div class="section">
    <h2>总体评价</h2>
    <p>${result.overallFeedback}</p>
  </div>

  <div class="section">
    <h2>薄弱知识点</h2>
    <ul class="suggestion-list weak-list">
      ${result.weakPoints.map((w) => `<li>${w}</li>`).join("")}
    </ul>
  </div>

  <div class="section">
    <h2>学习建议</h2>
    <ul class="suggestion-list">
      ${result.studySuggestions.map((s) => `<li>${s}</li>`).join("")}
    </ul>
  </div>
</body>
</html>`;
}
