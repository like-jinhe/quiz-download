import { GoogleGenAI, Type } from "@google/genai";
import { Question, QuizResult, QuizSchema, AnalysisSchema, Role, ROLE_LABELS, QuizHistoryItem } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-2.5-flash";

const getRoleDescription = (role: Role): string => {
  switch (role) {
    case Role.PROGRAMMER:
      return "程序员/软件工程师。场景包括：线上故障回滚、需求变更冲突、代码评审互怼、技术栈选型博弈。";
    case Role.PRODUCT_MANAGER:
      return "产品经理。场景包括：老板不讲理的需求、研发拒绝开发、数据指标下跌、跨部门资源撕逼。";
    case Role.DESIGNER:
      return "设计师。场景包括：五彩斑斓的黑、Logo放大的同时缩小、甲方的奇葩审美、开发还原度极低。";
    case Role.SALES:
      return "销售/商务。场景包括：客户画饼、业绩对赌、应酬潜规则、竞品恶意竞争。";
    default:
      return "通用职场人。场景包括：会议室政治、邮件回复艺术、同事甩锅、向上管理。";
  }
};

export const generateQuestions = async (role: Role = Role.GENERAL): Promise<Question[]> => {
  try {
    const roleDesc = getRoleDescription(role);
    const roleName = ROLE_LABELS[role];

    const prompt = `
      生成一套包含5个问题的“${roleName}版职场生存智商测试题”。
      
      **关键要求：**
      1. **深度定制**：你是${roleName}领域的资深老鸟。题目必须紧扣该职业的痛点。
         - ${roleDesc}
      2. **逻辑内核**：虽然外壳是职业吐槽，但内核要是逻辑推理、优先级判断、博弈论或情商测试。
      3. **风格**：简体中文。辛辣、黑色幽默、这就很真实。
      4. **难度**：中等偏难，需要思考一转弯。
      
      输出必须严格遵循提供的 JSON 格式。
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: QuizSchema,
        systemInstruction: "你是一位职场生存专家，擅长通过压力测试评估不同岗位人才的潜质。"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    
    const rawQuestions = JSON.parse(text);
    
    // Add IDs if missing and sanitizing
    return rawQuestions.map((q: any, index: number) => ({
      ...q,
      id: index + 1
    }));

  } catch (error) {
    console.error("Error generating questions:", error);
    throw error;
  }
};

export const analyzePerformance = async (
  score: number, 
  total: number, 
  history: {question: string, correct: boolean, category: string}[],
  role: Role
): Promise<QuizResult> => {
  try {
    const prompt = `
      基于以下“${ROLE_LABELS[role]}”职场测试结果生成分析报告：
      得分：${score}/${total}
      
      答题记录：
      ${JSON.stringify(history)}
      
      请生成一份RPG角色属性卡风格的报告。
      
      要求：
      1. **Title**: 给一个符合${ROLE_LABELS[role]}职业特色的霸气或搞笑称号（例如程序员可以是“全栈防脱发专家”或“Bug制造机”）。
      2. **Description**: 用行话分析他的逻辑能力。
      3. **Traits**: 3个短语标签，带有职业特色（如“人肉编译器”、“需求过滤网”）。
      
      必须使用简体中文。
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: AnalysisSchema,
        systemInstruction: "你是一位毒舌但专业的职业规划师。"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    const analysis = JSON.parse(text);

    return {
      score,
      totalQuestions: total,
      ...analysis
    };

  } catch (error) {
    console.error("Error analyzing results:", error);
    return {
      score,
      totalQuestions: total,
      title: "职场潜伏者",
      description: "虽然系统刚才开小差了，但你显然具备在混乱中生存的能力。",
      percentile: 60,
      traits: ["情绪稳定", "遇事不慌", "重启试试"]
    };
  }
};