import { GoogleGenAI } from "@google/genai";

export interface NutritionItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_size: number;
  serving_unit: string;
}

export interface NutritionResponse {
  description: string;
  items: NutritionItem[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    description: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          calories: { type: "number" },
          protein: { type: "number" },
          carbs: { type: "number" },
          fat: { type: "number" },
          serving_size: { type: "number" },
          serving_unit: { type: "string" },
        },
        required: ["name", "calories", "protein", "carbs", "fat", "serving_size", "serving_unit"],
      },
    },
    totals: {
      type: "object",
      properties: {
        calories: { type: "number" },
        protein: { type: "number" },
        carbs: { type: "number" },
        fat: { type: "number" },
      },
      required: ["calories", "protein", "carbs", "fat"],
    },
  },
  required: ["description", "items", "totals"],
};

const SYSTEM_INSTRUCTION = `You are a nutrition analysis assistant with access to comprehensive food composition data (USDA FoodData Central, FDA standards).

When given a meal description or image:
- Break the meal into individual components (e.g., "chicken sandwich" → bread, chicken, lettuce, mayo)
- Use realistic, typical serving sizes for the context (home cooking, restaurant, etc.)
- Round calories to the nearest whole number; round macros to one decimal place
- All numeric values must be actual numbers, never strings
- The totals object must equal the exact mathematical sum of all items
- If portions are ambiguous, use standard single-serve sizes`;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY environment variable is not set");
  return new GoogleGenAI({ apiKey });
}

export async function analyzeText(query: string): Promise<NutritionResponse> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-lite",
    contents: `Analyze the nutritional content of this meal: ${query}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) throw new Error("Empty response from Gemini");
  return JSON.parse(text) as NutritionResponse;
}

export async function analyzeImage(
  base64Data: string,
  mimeType: string
): Promise<NutritionResponse> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-lite",
    contents: [
      {
        inlineData: { data: base64Data, mimeType },
      },
      {
        text: "Identify all food items visible in this image and analyze their nutritional content. Break down each distinct food item separately.",
      },
    ],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) throw new Error("Empty response from Gemini");
  return JSON.parse(text) as NutritionResponse;
}
