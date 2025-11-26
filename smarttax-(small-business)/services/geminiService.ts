import { GoogleGenAI, Type } from "@google/genai";
import { TransactionType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Parse natural language into a structured transaction
export const parseTransactionFromText = async (text: string): Promise<{
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  date: string;
}> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Extract transaction details from this text: "${text}". 
      Return a JSON object. 
      For 'type', infer if it is 'income' or 'expense'.
      For 'category', choose a best fit from standard accounting categories in Chinese.
      For 'date', use YYYY-MM-DD format. If not specified, use today's date (${new Date().toISOString().split('T')[0]}).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.NUMBER },
            type: { type: Type.STRING, enum: ["income", "expense"] },
            category: { type: Type.STRING },
            description: { type: Type.STRING },
            date: { type: Type.STRING },
          },
          required: ["amount", "type", "category", "description", "date"],
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini Parse Error:", error);
    throw error;
  }
};

// Analyze a receipt image
export const analyzeReceiptImage = async (base64Image: string): Promise<{
  amount: number;
  date: string;
  merchant: string;
  items: string[];
}> => {
  try {
    // Determine mimeType from base64 string
    const mimeType = base64Image.split(';')[0].split(':')[1] || 'image/jpeg';
    const base64Data = base64Image.split(',')[1];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
          {
            text: "Analyze this receipt. Extract the total amount, date, merchant name, and a list of items purchased.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                amount: { type: Type.NUMBER, description: "Total numerical amount on receipt" },
                date: { type: Type.STRING, description: "YYYY-MM-DD format" },
                merchant: { type: Type.STRING, description: "Store or Vendor name" },
                items: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["amount", "merchant"]
        }
      },
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("Failed to analyze receipt");
  } catch (error) {
    console.error("Gemini Receipt Error:", error);
    throw error;
  }
};

// Chat with AI Advisor
export const getTaxAdvice = async (history: {role: string, content: string}[], userMessage: string): Promise<string> => {
    try {
        const chat = ai.chats.create({
            model: "gemini-2.5-flash",
            config: {
                systemInstruction: "You are an expert tax advisor for Chinese small-scale taxpayers (小规模纳税人) specifically in Shenzhen. \n\nKey Knowledge:\n1. VAT: 1% or 3%. Exemption if quarterly sales <= 300k RMB.\n2. Surcharges: City Maint (7% in Shenzhen), Edu Surcharge (3%), Local Edu (2%). Apply 50% reduction ('Six Taxes Two Fees') for small-scale.\n3. Corporate Income Tax: Small Low-Profit Enterprises pay effective 5% (policy varies, keep current).\n4. Stamp Duty: Purchase/Sales contracts 0.03%, apply 50% reduction.\n\nKeep answers short, practical, and tailored to Shenzhen regulations."
            },
            history: history.map(h => ({
                role: h.role,
                parts: [{ text: h.content }]
            }))
        });

        const result = await chat.sendMessage({ message: userMessage });
        return result.text || "Sorry, I couldn't generate a response.";
    } catch (error) {
        console.error("Gemini Chat Error", error);
        return "AI Service is currently unavailable.";
    }
}