
"use server";

import { z } from "zod";
import { callGeminiAPI } from "@/lib/gemini-client";

const GenerateRecipeFromIngredientsInputSchema = z.object({
  ingredients: z
    .array(z.string().nonempty())
    .nonempty()
    .describe("A list of ingredients to generate a recipe from."),
});

export type GenerateRecipeFromIngredientsInput = z.infer<typeof GenerateRecipeFromIngredientsInputSchema>;

const GenerateRecipeFromIngredientsOutputSchema = z.object({
  recipeName: z.string().describe("The name of the generated recipe."),
  ingredientsList: z.string().describe("A list of ingredients with amounts needed for the recipe."),
  cookingInstructions: z.string().describe("Step-by-step cooking instructions for the recipe."),
});

export type GenerateRecipeFromIngredientsOutput = z.infer<typeof GenerateRecipeFromIngredientsOutputSchema>;

const cleanJson = (text: string) => {
    const match = text.match(/```json\n([\s\S]*?)\n```/);
    return match ? match[1] : text;
}

export async function generateRecipeFromIngredients(input: GenerateRecipeFromIngredientsInput): Promise<GenerateRecipeFromIngredientsOutput> {
  const prompt = `You are a professional chef. Based on the following ingredients, generate a recipe with a name, a list of ingredients with amounts, and step-by-step cooking instructions. Return a JSON object with three fields: "recipeName" (string), "ingredientsList" (string), and "cookingInstructions" (string).

Ingredients:
${input.ingredients.map((ingredient) => `- ${ingredient}`).join("\n")}`;

  try {
    const responseText = await callGeminiAPI(prompt);
    const cleanedText = cleanJson(responseText);
    const parsedResponse = JSON.parse(cleanedText);
    const validatedResponse = GenerateRecipeFromIngredientsOutputSchema.safeParse(parsedResponse);

    if (!validatedResponse.success) {
      throw new Error(`Invalid response format: ${validatedResponse.error.message}`);
    }

    return validatedResponse.data;
  } catch (error) {
    throw new Error(`Failed to generate recipe: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}
