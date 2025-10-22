
"use server";

import { z } from "zod";
import { callGeminiAPI } from "@/lib/gemini-client";

const DetectIngredientsFromImageInputSchema = z.object({
  photoDataUri: z
    .string()
    .regex(/^data:image\/(jpeg|png|webp);base64,/, "Invalid data URI format.")
    .describe(
      "A photo of ingredients, as a data URI that must include a MIME type and use Base64 encoding."
    ),
});

export type DetectIngredientsFromImageInput = z.infer<typeof DetectIngredientsFromImageInputSchema>;

const DetectIngredientsFromImageOutputSchema = z.object({
  isFood: z.boolean().describe("Whether or not the image is food."),
  ingredients: z.array(z.string()).describe("The ingredients detected in the image."),
});

export type DetectIngredientsFromImageOutput = z.infer<typeof DetectIngredientsFromImageOutputSchema>;

const cleanJson = (text: string) => {
    const match = text.match(/```json\n([\s\S]*?)\n```/);
    return match ? match[1] : text;
}

export async function detectIngredientsFromImage(input: DetectIngredientsFromImageInput): Promise<DetectIngredientsFromImageOutput> {
  const prompt = `Analyze the provided image and determine if it depicts food. If it is food, list the ingredients visible in the image. Return a JSON object with two fields: "isFood" (boolean) indicating whether the image is food, and "ingredients" (array of strings) listing the detected ingredients. If the image is not food, return { "isFood": false, "ingredients": [] }.`;

  try {
    const responseText = await callGeminiAPI(prompt, input.photoDataUri);
    const cleanedText = cleanJson(responseText);
    const parsedResponse = JSON.parse(cleanedText);
    const validatedResponse = DetectIngredientsFromImageOutputSchema.safeParse(parsedResponse);

    if (!validatedResponse.success) {
      throw new Error(`Invalid response format: ${validatedResponse.error.message}`);
    }

    return validatedResponse.data;
  } catch (error) {
    throw new Error(`Failed to detect ingredients: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
