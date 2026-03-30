import type { GenerateRequest, GenerateResponse, GeneratedQuestion, GradingResult } from "./constants";

interface AIConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

function getAIConfig(): AIConfig {
  // Priority: OpenRouter > Anthropic > DashScope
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

export async function generateQuestions(req: GenerateRequest): Promise<GenerateResponse> {
  const config = getAIConfig();

  const questionTypeStr = req.questionTypes
    .map((t) => QUESTION_TYPE_LABELS[t] || t)
    .join("、");

  const prompt = `你是一名资深的中国${req.examType}命题教师，熟悉${req.province}${req.city ? req.city + "市" : ""}的考试大纲和命题风格。

请根据以下要求生成${req.questionCount}道${req.examType}${QUESTION_TYPE_LABELS[req.questionTypes[0]] || ""}练习题：

【科目】${req.subject}
【考试类型】${req.examType}
【地区】${req.province}${req.city ? " " + req.city : ""}
【知识点】${req.knowledgePoints}
【教学进度】${req.teachingProgress}
【重难点】${req.keyDifficulties}
【难度】${DIFFICULTY_LABELS[req.difficulty] || req.difficulty}
【题型要求】${questionTypeStr}
【题目数量】${req.questionCount}道

要求：
1. 题目必须符合${req.province}地区${req.examType}的考纲要求和命题风格
2. 难度为"${DIFFICULTY_LABELS[req.difficulty]}"级别
3. 每道题必须包含详细的解题过程和答案解析
4. 选择题必须有A/B/C/D四个选项
5. 知识点覆盖要全面，不要重复
6. 题目表述清晰准确，符合考试规范

请以JSON格式返回，格式如下：
{
  "title": "试卷标题（包含科目和知识点信息）",
  "subtitle": "适用信息（包含地区、年级等）",
  "questions": [
    {
      "id": 1,
      "type": "choice|fill|short_answer|calculation|essay|reading|experiment",
      "typeLabel": "选择题|填空题|...",
      "question": "题目内容",
      "options": ["A. 选项1", "B. 选项2", "C. 选项3", "D. 选项4"],
      "answer": "正确答案",
      "explanation": "详细解析过程",
      "difficulty": "easy|medium|hard",
      "knowledgePoint": "对应知识点"
    }
  ]
}

只返回JSON，不要有其他内容。`;

  const isAnthropic = config.baseUrl.includes("anthropic.com") && !config.baseUrl.includes("openrouter");

  let body: string;
  let headers: Record<string, string>;

  if (isAnthropic) {
    headers = {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    };
    body = JSON.stringify({
      model: config.model,
      max_tokens: 8000,
      messages: [{ role: "user", content: prompt }],
    });
  } else {
    headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    };
    body = JSON.stringify({
      model: config.model,
      max_tokens: 8000,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });
  }

  const response = await fetch(
    isAnthropic ? `${config.baseUrl}/messages` : `${config.baseUrl}/chat/completions`,
    { method: "POST", headers, body }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 请求失败 (${response.status}): ${errorText}`);
  }

  const data = await response.json();

  let content: string;
  if (isAnthropic) {
    content = data.content[0].text;
  } else {
    content = data.choices[0].message.content;
  }

  // Extract JSON from the response
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("AI 返回的内容中未找到有效的 JSON 数据");
  }

  const result: GenerateResponse = JSON.parse(jsonMatch[0]);
  return result;
}

export async function gradeHomework(
  images: string[],
  questions: GeneratedQuestion[],
  studentName?: string
): Promise<GradingResult> {
  const config = getAIConfig();

  const questionsText = questions
    .map((q, i) => `第${i + 1}题 (${q.typeLabel}): ${q.question}\n正确答案: ${q.answer}`)
    .join("\n\n");

  const prompt = `你是一名经验丰富的阅卷老师。请仔细查看学生的手写作业照片，对照以下标准答案进行批改。

【标准答案】
${questionsText}

请对每道题进行批改：
1. 识别学生的手写答案
2. 与标准答案对比
3. 给出得分（每题10分满分）
4. 给出针对性评语

最后请给出：
- 总体评价
- 薄弱知识点
- 具体学习建议

请以JSON格式返回：
{
  "studentName": "${studentName || "学生"}",
  "totalScore": 85,
  "maxScore": ${questions.length * 10},
  "percentage": 85,
  "details": [
    {
      "questionId": 1,
      "score": 10,
      "maxScore": 10,
      "isCorrect": true,
      "studentAnswer": "学生写的答案",
      "correctAnswer": "标准答案",
      "feedback": "评语"
    }
  ],
  "overallFeedback": "总体评价",
  "studySuggestions": ["建议1", "建议2"],
  "weakPoints": ["薄弱点1", "薄弱点2"]
}

只返回JSON，不要有其他内容。`;

  const isAnthropic = config.baseUrl.includes("anthropic.com") && !config.baseUrl.includes("openrouter");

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

  let body: string;
  let headers: Record<string, string>;

  if (isAnthropic) {
    headers = {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    };
    body = JSON.stringify({
      model: config.model,
      max_tokens: 8000,
      messages: [
        {
          role: "user",
          content: [
            ...imageContents,
            { type: "text", text: prompt },
          ],
        },
      ],
    });
  } else {
    headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    };
    body = JSON.stringify({
      model: config.model,
      max_tokens: 8000,
      messages: [
        {
          role: "user",
          content: [
            ...imageContents,
            { type: "text", text: prompt },
          ],
        },
      ],
    });
  }

  const response = await fetch(
    isAnthropic ? `${config.baseUrl}/messages` : `${config.baseUrl}/chat/completions`,
    { method: "POST", headers, body }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API 请求失败 (${response.status}): ${errorText}`);
  }

  const data = await response.json();

  let content: string;
  if (isAnthropic) {
    content = data.content[0].text;
  } else {
    content = data.choices[0].message.content;
  }

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("AI 返回的内容中未找到有效的 JSON 数据");
  }

  return JSON.parse(jsonMatch[0]);
}
