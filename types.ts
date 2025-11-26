import { Type } from "@google/genai";

export enum AppState {
  AUTH = 'AUTH',
  INTRO = 'INTRO',
  ROLE_SELECTION = 'ROLE_SELECTION',
  GENERATING = 'GENERATING',
  QUIZ = 'QUIZ',
  ANALYZING = 'ANALYZING',
  RESULTS = 'RESULTS',
  ERROR = 'ERROR'
}

export enum Role {
  PROGRAMMER = 'PROGRAMMER',
  PRODUCT_MANAGER = 'PRODUCT_MANAGER',
  DESIGNER = 'DESIGNER',
  SALES = 'SALES',
  GENERAL = 'GENERAL'
}

export const ROLE_LABELS: Record<Role, string> = {
  [Role.PROGRAMMER]: "全栈开发",
  [Role.PRODUCT_MANAGER]: "产品经理",
  [Role.DESIGNER]: "交互设计",
  [Role.SALES]: "王牌销售",
  [Role.GENERAL]: "职场通用"
};

export interface QuizHistoryItem {
  timestamp: number;
  score: number;
  total: number;
  role: Role;
  title: string;
}

export interface User {
  username: string;
  history: QuizHistoryItem[];
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: number;
  text: string;
  category: string; 
  options: QuestionOption[];
  correctOptionId: string;
}

export interface QuizResult {
  score: number;
  totalQuestions: number;
  title: string;
  description: string;
  percentile: number;
  traits: string[];
}

export const QuizSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      text: { type: Type.STRING, description: "The question text. Make it challenging." },
      category: { type: Type.STRING, description: "Category: Logic, Math, Pattern, or Verbal" },
      options: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING, description: "A unique letter identifier like A, B, C, D" },
            text: { type: Type.STRING, description: "The answer text" }
          },
          required: ["id", "text"]
        }
      },
      correctOptionId: { type: Type.STRING, description: "The id of the correct option" }
    },
    required: ["text", "category", "options", "correctOptionId"]
  }
};

export const AnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A creative MBTI-style title (e.g., 'The Strategic Logician')" },
    description: { type: Type.STRING, description: "A 2-3 sentence assessment of their cognitive performance." },
    percentile: { type: Type.NUMBER, description: "Estimated IQ percentile (1-99) based on score difficulty." },
    traits: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "3 key cognitive traits displayed."
    }
  },
  required: ["title", "description", "percentile", "traits"]
};