export const SUBJECTS = {
  中考: [
    { value: "math", label: "数学" },
    { value: "chinese", label: "语文" },
    { value: "english", label: "英语" },
    { value: "physics", label: "物理" },
    { value: "chemistry", label: "化学" },
    { value: "biology", label: "生物" },
    { value: "history", label: "历史" },
    { value: "geography", label: "地理" },
    { value: "politics", label: "道德与法治" },
  ],
  高考: [
    { value: "math", label: "数学" },
    { value: "chinese", label: "语文" },
    { value: "english", label: "英语" },
    { value: "physics", label: "物理" },
    { value: "chemistry", label: "化学" },
    { value: "biology", label: "生物" },
    { value: "history", label: "历史" },
    { value: "geography", label: "地理" },
    { value: "politics", label: "政治" },
  ],
};

export const DIFFICULTIES = [
  { value: "easy", label: "基础题", description: "夯实基础，适合课后巩固" },
  { value: "medium", label: "中等题", description: "能力提升，适合日常训练" },
  { value: "hard", label: "拔高题", description: "挑战难度，适合考前冲刺" },
  { value: "mixed", label: "混合难度", description: "基础+中等+拔高按比例组合" },
];

export const QUESTION_TYPES = [
  { value: "choice", label: "选择题" },
  { value: "fill", label: "填空题" },
  { value: "short_answer", label: "简答题" },
  { value: "calculation", label: "计算题" },
  { value: "essay", label: "作文/论述题" },
  { value: "reading", label: "阅读理解" },
  { value: "experiment", label: "实验探究题" },
];

export const PROVINCES = [
  "北京", "上海", "天津", "重庆",
  "河北", "山西", "辽宁", "吉林", "黑龙江",
  "江苏", "浙江", "安徽", "福建", "江西", "山东",
  "河南", "湖北", "湖南", "广东", "海南",
  "四川", "贵州", "云南", "陕西", "甘肃",
  "青海", "内蒙古", "广西", "西藏", "宁夏", "新疆",
];

export const QUESTION_COUNTS = [5, 10, 15, 20, 25, 30];

export type ExamType = "中考" | "高考";

export interface GenerateRequest {
  examType: ExamType;
  subject: string;
  province: string;
  city: string;
  knowledgePoints: string;
  teachingProgress: string;
  keyDifficulties: string;
  difficulty: string;
  questionTypes: string[];
  questionCount: number;
}

export interface GeneratedQuestion {
  id: number;
  type: string;
  typeLabel: string;
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
  difficulty: string;
  knowledgePoint: string;
}

export interface GenerateResponse {
  title: string;
  subtitle: string;
  questions: GeneratedQuestion[];
}

export interface GradeRequest {
  images: string[]; // base64 encoded images
  questions: GeneratedQuestion[];
  studentName?: string;
}

export interface GradingResult {
  studentName: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  details: {
    questionId: number;
    score: number;
    maxScore: number;
    isCorrect: boolean;
    studentAnswer: string;
    correctAnswer: string;
    feedback: string;
  }[];
  overallFeedback: string;
  studySuggestions: string[];
  weakPoints: string[];
}
