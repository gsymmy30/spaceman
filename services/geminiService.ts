import { GoogleGenAI, Type } from "@google/genai";
import { MissionLog } from '../types';

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const generateMissionLog = async (trackName: string): Promise<MissionLog> => {
  if (!apiKey) {
    return {
      destination: 'Unknown Sector',
      description: 'API Key missing. Navigation systems offline. Proceeding manually into the void.',
      dangerLevel: 'N/A'
    };
  }

  try {
    const model = 'gemini-2.5-flash';
    const prompt = `The user is playing a music track titled "${trackName}". 
    Generate a fictional, sci-fi spaceship mission log entry. 
    Describe a futuristic planetary destination or cosmic anomaly we are approaching that matches the "vibe" of this track name. 
    Be creative, using technobabble and atmospheric descriptions.`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            destination: { type: Type.STRING, description: "Name of the planet or cosmic entity" },
            description: { type: Type.STRING, description: "2-3 sentences describing the visual atmosphere and sensors readings" },
            dangerLevel: { type: Type.STRING, description: "e.g. Low, Moderate, Critical, Extreme" }
          },
          required: ["destination", "description", "dangerLevel"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as MissionLog;

  } catch (error) {
    console.error("Gemini Mission Log Error:", error);
    return {
      destination: 'Deep Space Void',
      description: 'Communication relays interfered by cosmic radiation. Unable to download sector data.',
      dangerLevel: 'Unknown'
    };
  }
};