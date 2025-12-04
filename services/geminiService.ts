import { GoogleGenAI } from "@google/genai";
import { InstallmentPlan, PaymentStatus } from "../types";

const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY is not set. Gemini features will be disabled.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateFinancialInsight = async (plans: InstallmentPlan[]): Promise<string> => {
  const ai = getAIClient();
  if (!ai) return "AI services are unavailable. Please configure your API Key.";

  // Prepare a summary of the data for the model
  const summary = plans.map(p => {
    const totalPaid = p.schedule.filter(s => s.status === PaymentStatus.PAID).reduce((sum, s) => sum + s.amount, 0);
    const pending = p.schedule.filter(s => s.status === PaymentStatus.PENDING).reduce((sum, s) => sum + s.amount, 0);
    const overdue = p.schedule.filter(s => s.status === PaymentStatus.OVERDUE).reduce((sum, s) => sum + s.amount, 0);
    
    return `
      Plan: ${p.title} (${p.type})
      Items: ${p.items}
      Total Amount: ${p.totalAmount}
      Paid so far: ${totalPaid}
      Pending: ${pending}
      Overdue: ${overdue}
      End Date: ${p.endDate}
    `;
  }).join('\n---\n');

  const prompt = `
    You are a financial advisor assistant. Analyze the following installment plans and provide a concise, helpful summary for the user.
    
    Data:
    ${summary}

    Please provide:
    1. A quick health check (Are they overburdened?).
    2. Upcoming risks (e.g. overdue payments).
    3. One actionable tip for better management.
    
    Keep the tone friendly, encouraging, and professional. Keep it under 200 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Could not generate insights at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "An error occurred while analyzing your data.";
  }
};
