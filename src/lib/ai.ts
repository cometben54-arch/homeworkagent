import type { GenerateRequest, GenerateResponse, GeneratedQuestion, GradingResult } from "./constants";

interface AIConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

function getAIConfig(): AIConfig {
  if (process.env.OPENROUTER_API_KEY) {
    return {
      apiKey: process.env.OPENROUTER_API_KEY,
      baseUrl: process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
      model: "anthropic/claude-sonnet-4",
    };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return {
      apiKey: process.env.ANTHROPIC_API_KEY,
      baseUrl: "https://api.anthropic.com/v1",
      model: "claude-sonnet-4-20250514",
    };
  }
  if (process.env.DASHSCOPE_API_KEY) {
    return {
      apiKey: process.env.DASHSCOPE_API_KEY,
      baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
      model: "qwen-max",
    };
  }
  throw new Error("未配置任何 AI API 密钥。请在 .env 文件中设置 OPENROUTER_API_KEY、ANTHROPIC_API_KEY 或 DASHSCOPE_API_KEY。");
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  choice: "选择题",
  fill: "填空题",
  short_answer: "简答题",
  calculation: "计算题",
  essay: "作文/论述题",
  reading: "阅读理解",
  experiment: "实验探究题",
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "基础",
  medium: "中等",
  hard: "拔高",
  mixed: "混合",
};

/**
 * 统一的 AI 调用（OpenAI 兼容格式），支持 Edge Runtime
 */
async function callAI(
  messages: { role: string; content: string | unknown[] }[],
  maxTokens = 4096
): Promise<string> {
  const config = getAIConfig();
  const isAnthropic = config.baseUrl.includes("anthropic.com") && !config.baseUrl.includes("openrouter");

  let fetchUrl: string;
  let headers: Record<string, string>;
  let body: string;

  if (isAnthropic) {
    fetchUrl = `${config.baseUrl}/messages`;
    headers = {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    };
    body = JSON.stringify({
      model: config.model,
      max_tokens: maxTokens,
      messages,
    });
  } else {
    fetchUrl = `${config.baseUrl}/chat/completions`;
    headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    };
    body = JSON.stringify({
      model: config.model,
      max_tokens: maxTokens,
      messages,
      temperature: 0.7,
    });
  }

  const response = await fetch(fetchUrl, { method: "POST", headers, body });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 请求失败 (${response.status}): ${errorText}`);
  }

  const data = await response.json();

  if (isAnthropic) {
    return data.content[0].text;
  }
  return data.choices[0].message.content;
}

function extractJSON(text: string): string {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("AI 返回的内容中未找到有效的 JSON 数据");
  }
  return match[0];
}

export async function generateQuestions(req: GenerateRequest): Promise<GenerateResponse> {
  const questionTypeStr = req.questionTypes
    .map((t) => QUESTION_TYPE_LABELS[t] || t)
    .join("、");

  const prompt = `你是一名资深的中国${req.examType}命题教师，熟悉${req.province}${req.city ? req.city + "市" : ""}的考试大纲和命题风格。

请根据以下要求生成${req.questionCount}道练习题：

【科目】${req.subject}
【考试类型】${req.examType}
【地区】${req.province}${req.city ? " " + req.city : ""}
【知识点】${req.knowledgePoints}
${req.teachingProgress ? `【教学进度】${req.teachingProgress}` : ""}
${req.keyDifficulties ? `【重难点】${req.keyDifficulties}` : ""}
【难度】${DIFFICULTY_LABELS[req.difficulty] || req.difficulty}
【题型要求】${questionTypeStr}
【题目数量】${req.questionCount}道

要求：
1. 符合${req.province}地区${req.examType}考纲要求和命题风格
2. 难度为"${DIFFICULTY_LABELS[req.difficulty]}"级别
3. 每道题包含答案和简要解析
4. 选择题必须有A/B/C/D四个选项
5. 知识点覆盖全面，不重复

返回JSON，格式：
{"title":"试卷标题","subtitle":"适用信息","questions":[{"id":1,"type":"choice","typeLabel":"选择题","question":"题目","options":["A. ..","B. ..","C. ..","D. .."],"answer":"答案","explanation":"解析","difficulty":"easy","knowledgePoint":"知识点"}]}

只返回JSON。`;

  const content = await callAI([{ role: "user", content: prompt }], 4096);
  return JSON.parse(extractJSON(content));
}

export async function gradeHomework(
  images: string[],
  questions: GeneratedQuestion[],
  studentName?: string
): Promise<GradingResult> {
  const config = getAIConfig();
  const isAnthropic = config.baseUrl.includes("anthropic.com") && !config.baseUrl.includes("openrouter");

  const questionsText = questions.length > 0
    ? questions.map((q, i) => `第${i + 1}题(${q.typeLabel}): ${q.question}\n答案: ${q.answer}`).join("\n")
    : "（未提供标准答案，请根据图片内容自行判断正误）";

  const prompt = `你是阅卷老师。查看学生手写作业照片并批改。

【标准答案】
${questionsText}

要求：识别手写答案，对比标准答案，每题10分打分，给出评语。

返回JSON：
{"studentName":"${studentName || "学生"}","totalScore":85,"maxScore":${Math.max(questions.length, 1) * 10},"percentage":85,"details":[{"questionId":1,"score":10,"maxScore":10,"isCorrect":true,"studentAnswer":"学生答案","correctAnswer":"标准答案","feedback":"评语"}],"overallFeedback":"总体评价","studySuggestions":["建议"],"weakPoints":["薄弱点"]}

只返回JSON。`;

  const imageContents = images.map((img) => {
    const mimeMatch = img.match(/^data:(image\/\w+);base64,/);
    const mediaType = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const base64Data = img.replace(/^data:image\/\w+;base64,/, "");

    if (isAnthropic) {
      return {
        type: "image" as const,
        source: { type: "base64" as const, media_type: mediaType, data: base64Data },
      };
    }
    return {
      type: "image_url" as const,
      image_url: { url: img },
    };
  });

  const messages = [
    {
      role: "user",
      content: [...imageContents, { type: "text", text: prompt }],
    },
  ];

  const content = await callAI(messages, 4096);
  return JSON.parse(extractJSON(content));
}
