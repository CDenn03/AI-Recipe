
"use server";

import { z } from "zod";
import { ai } from "@/ai/genkit";

const GenerateFallbackRecipeOutputSchema = z.object({
  recipeName: z.string().describe("The name of the dessert recipe."),
  ingredients: z.string().describe("A list of ingredients for the dessert recipe."),
  instructions: z.string().describe("Cooking instructions for the dessert recipe."),
});

export type GenerateFallbackRecipeOutput = z.infer<typeof GenerateFallbackRecipeOutputSchema>;

const generateFallbackRecipePrompt = ai.definePrompt({
    name: "generateFallbackRecipePrompt",
    output: { schema: GenerateFallbackRecipeOutputSchema },
    prompt: `You are a dessert chef. Generate a random dessert recipe, including the recipe name, a list of ingredients, and cooking instructions. Be creative and make it sound delicious!`
});

const generateFallbackRecipeFlow = ai.defineFlow({
    name: "generateFallbackRecipeFlow",
    outputSchema: GenerateFallbackRecipeOutputSchema
}, async () => {
    const { output } = await generateFallbackRecipePrompt();
    return output!;
});


export async function generateFallbackRecipe(): Promise<GenerateFallbackRecipeOutput> {
  return generateFallbackRecipeFlow();
}
