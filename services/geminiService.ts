import { GoogleGenAI, Type } from "@google/genai";
import { ProjectType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const humanizeCopyText = async (text: string, projectType: ProjectType): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a professional human copywriter and UI/UX designer. 
      Refine the following text from an AI-generated ${projectType} website. 
      Remove AI buzzwords (e.g., 'elevate', 'seamlessly', 'unleash', 'cutting-edge', 'empower'). 
      Make the tone professional, grounded, and specific. 
      Do NOT change technical IDs or code structure, only the visible copy within strings or tags.
      
      Input text: "${text}"`,
      config: {
        temperature: 0.7,
        topP: 0.95,
      }
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Gemini humanizeCopy error:", error);
    return text;
  }
};

export const suggestNewFileName = async (oldPath: string, contentSnippet: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Review this file path: "${oldPath}" and this content snippet: "${contentSnippet.substring(0, 500)}".
      AI builders often use generic names like 'Component1.tsx' or 'Layout-v2.tsx'.
      Suggest a semantic, human-friendly filename that a senior developer would use.
      Only return the filename string, e.g., 'FeatureCard.tsx'.`,
    });
    return response.text?.trim() || oldPath.split('/').pop() || oldPath;
  } catch (error) {
    return oldPath.split('/').pop() || oldPath;
  }
};