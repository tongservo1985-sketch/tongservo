import { GoogleGenAI, Type, Modality } from "@google/genai";
import { AgentProfile, ProjectTask, MarketTrend } from "../types";
import { WORKER_ARMY, C_SUITE } from "../constants";

const getAI = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API_KEY is missing from environment.");
  return new GoogleGenAI({ apiKey });
};

const REASONING_MODEL = "gemini-3-pro-preview"; 
const CREATIVE_MODEL = "gemini-3-flash-preview";
const TTS_MODEL = "gemini-2.5-flash-preview-tts";

/**
 * Robust JSON Parsing to handle cases where model might wrap JSON in markdown blocks
 */
const safeParseJSON = (text: string) => {
  try {
    const cleanText = text.replace(/```json\n?|```/g, "").trim();
    return JSON.parse(cleanText);
  } catch (e) {
    console.error("Failed to parse JSON response:", text);
    throw new Error("Invalid response format from AI intelligence service.");
  }
};

export const generateMarketTrend = async (): Promise<MarketTrend> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: CREATIVE_MODEL,
      contents: "Identify a high-value Micro-SaaS trend for creative workers. Return JSON with 'trend' (Thai), 'sector' (Thai), 'opportunity' (Thai), and 'projectName' (kebab-case).",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trend: { type: Type.STRING },
            sector: { type: Type.STRING },
            opportunity: { type: Type.STRING },
            projectName: { type: Type.STRING }
          },
          required: ["trend", "sector", "opportunity", "projectName"]
        }
      }
    });
    return safeParseJSON(response.text || "{}");
  } catch (error: any) {
    throw new Error(`Market Analysis Failed: ${error.message}`);
  }
};

export const getCEODecision = async (trend: MarketTrend): Promise<{ vision: string; kpis: string[] }> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: REASONING_MODEL,
      contents: `Set strategic vision for Micro-SaaS: ${trend.trend}. Objective: ${trend.opportunity}. Return JSON with 'vision' (Thai) and 'kpis' (array of strings in Thai).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vision: { type: Type.STRING },
            kpis: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["vision", "kpis"]
        }
      }
    });
    return safeParseJSON(response.text || "{}");
  } catch (error: any) {
    throw new Error(`CEO Decision Logic Error: ${error.message}`);
  }
};

export const getPMPlan = async (vision: string, kpis: string[]): Promise<ProjectTask[]> => {
  try {
    const ai = getAI();
    const agentsList = [...C_SUITE, ...WORKER_ARMY].map(a => `${a.id}: ${a.specialty}`).join(", ");
    const response = await ai.models.generateContent({
      model: REASONING_MODEL,
      contents: `Create an 8-10 step technical development plan for: ${vision}. Use these agents: ${agentsList}. Return JSON array of objects with 'id', 'title', and 'assignedAgentId'.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              assignedAgentId: { type: Type.STRING }
            },
            required: ["id", "title", "assignedAgentId"]
          }
        }
      }
    });
    const raw = safeParseJSON(response.text || "[]");
    let offset = 0;
    return raw.map((t: any) => {
      const d = 3;
      const task = { ...t, status: 'pending', duration: d, startOffset: offset };
      offset += d;
      return task;
    });
  } catch (error: any) {
    throw new Error(`PM Project Scheduling Error: ${error.message}`);
  }
};

export const executeAgentTask = async (
  agent: AgentProfile, 
  task: ProjectTask, 
  vision: string, 
  previousTasks: ProjectTask[]
): Promise<string> => {
  try {
    const ai = getAI();
    const context = previousTasks
      .filter(t => t.status === 'completed' && t.output)
      .map(t => `\n### File Ref: ${t.title}\n${t.output?.substring(0, 800)}...`)
      .join("\n");

    const prompt = `
      Role: ${agent.name} (${agent.specialty})
      Project: ${vision}
      Current Objective: ${task.title}

      STRICT OUTPUT FORMAT:
      You MUST provide actual source code or documentation.
      Every single file MUST start with "### " followed by the filename (e.g. "### src/App.js") on a NEW LINE.
      Immediately followed by a code block with correct syntax highlighting.

      Example:
      ### src/index.js
      \`\`\`javascript
      // code
      \`\`\`

      Provide the complete output for this task.
      ${context ? `Project Context So Far:\n${context}` : ""}
    `;

    const response = await ai.models.generateContent({
      model: CREATIVE_MODEL,
      contents: prompt
    });
    
    if (!response.text || response.text.trim().length < 50) {
      throw new Error(`Agent ${agent.name} produced insufficient output for task: ${task.title}`);
    }

    return response.text;
  } catch (error: any) {
    throw new Error(`Agent Task Execution Failed (${agent.id}): ${error.message}`);
  }
};

export const generateSpeech = async (text: string): Promise<string | null> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: [{ parts: [{ text: `พูดด้วยเสียงภาษาไทยที่เป็นธรรมชาติที่สุด: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  } catch (error) {
    console.warn("TTS Service unavailable", error);
    return null;
  }
};