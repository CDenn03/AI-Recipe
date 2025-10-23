
"use server";

import { z } from "zod";
import { ai } from "@/ai/genkit";

const GenerateRecipeForFoodInputSchema = z.object({
  foodName: z
    .string()
    .nonempty()
    .describe("The name of a food to generate a recipe for."),
});

export type GenerateRecipeForFoodInput = z.infer<typeof GenerateRecipeForFoodInputSchema>;

const GenerateRecipeForFoodOutputSchema = z.object({
  recipeName: z.string().describe("The name of the generated recipe."),
  ingredientsList: z.string().describe("A list of ingredients with amounts needed for the recipe."),
  cookingInstructions: z.string().describe("Step-by-step cooking instructions for the recipe."),
});

export type GenerateRecipeForFoodOutput = z.infer<typeof GenerateRecipeForFoodOutputSchema>;

const generateRecipeForFoodPrompt = ai.definePrompt({
    name: "generateRecipeForFoodPrompt",
    input: { schema: GenerateRecipeForFoodInputSchema },
    output: { schema: GenerateRecipeForFoodOutputSchema },
    prompt: `You are a professional chef. Based on the following food name, generate a recipe with a name, a list of ingredients with amounts, and step-by-step cooking instructions. The generated recipe name should be the same as or very similar to the food name provided.

Food Name: {{foodName}}`
});

const generateRecipeForFoodFlow = ai.defineFlow({
    name: "generateRecipeForFoodFlow",
    inputSchema: GenerateRecipeForFoodInputSchema,
    outputSchema: GenerateRecipeForFoodOutputSchema
}, async (input) => {
    const { output } = await generateRecipeForFoodPrompt(input);
    return output!;
});


export async function generateRecipeForFood(input: GenerateRecipeForFoodInput): Promise<GenerateRecipeForFoodOutput> {
  return generateRecipeForFoodFlow(input);
}
