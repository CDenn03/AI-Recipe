
"use server";

import { z } from "zod";
import { callGeminiAPI } from "@/lib/gemini-client";

const GenerateFallbackRecipeOutputSchema = z.object({
  recipeName: z.string().describe("The name of the dessert recipe."),
  ingredients: z.string().describe("A list of ingredients for the dessert recipe."),
  instructions: z.string().describe("Cooking instructions for the dessert recipe."),
});

export type GenerateFallbackRecipeOutput = z.infer<typeof GenerateFallbackRecipeOutputSchema>;

const cleanJson = (text: string) => {
    const match = text.match(/```json\n([\s\S]*?)\n```/);
    return match ? match[1] : text;
}

export async function generateFallbackRecipe(): Promise<GenerateFallbackRecipeOutput> {
  const prompt = `You are a dessert chef. Generate a random dessert recipe, including the recipe name, a list of ingredients, and cooking instructions. Be creative and make it sound delicious! Return a JSON object with three fields: "recipeName" (string), "ingredients" (string), and "instructions" (string).`;

  try {
    const responseText = await callGeminiAPI(prompt);
    const cleanedText = cleanJson(responseText);
    const parsedResponse = JSON.parse(cleanedText);
    const validatedResponse = GenerateFallbackRecipeOutputSchema.safeParse(parsedResponse);

    if (!validatedResponse.success) {
      throw new Error(`Invalid response format: ${validatedResponse.error.message}`);
    }

    return validatedResponse.data;
  } catch (error) {
    throw new Error(`Failed to generate fallback recipe: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
