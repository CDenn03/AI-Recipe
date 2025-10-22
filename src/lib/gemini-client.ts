import { z } from "zod";

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent";
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  throw new Error("GEMINI_API_KEY is not set in environment variables.");
}

const GeminiResponseSchema = z.object({
  candidates: z.array(
    z.object({
      content: z.object({
        parts: z.array(
          z.object({
            text: z.string(),
          })
        ),
      }),
    })
  ),
});

export async function callGeminiAPI(prompt: string, imageDataUri?: string): Promise<string> {
  try {
    const body: any = {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    };

    if (imageDataUri) {
      const [mimeType, base64Data] = imageDataUri.split(";base64,");
      body.contents[0].parts.push({
        inlineData: {
          mimeType: mimeType.replace("data:", ""),
          data: base64Data,
        },
      });
    }

    const response = await fetch(`${GEMINI_API_URL}?key=${API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Gemini API request failed: ${response.statusText}`);
    }

    const data = await response.json();
    const parsed = GeminiResponseSchema.safeParse(data);

    if (!parsed.success) {
      throw new Error(`Invalid Gemini API response: ${parsed.error.message}`);
    }

    const text = parsed.data.candidates[0]?.content.parts[0]?.text;
    if (!text) {
      throw new Error("No text content returned from Gemini API.");
    }

    return text;
  } catch (error) {
    throw new Error(`Gemini API call failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}