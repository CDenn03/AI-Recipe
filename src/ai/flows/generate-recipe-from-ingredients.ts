
"use server";

import { z } from "zod";
import { ai } from "@/ai/genkit";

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

const generateRecipeFromIngredientsPrompt = ai.definePrompt({
    name: "generateRecipeFromIngredientsPrompt",
    input: { schema: GenerateRecipeFromIngredientsInputSchema },
    output: { schema: GenerateRecipeFromIngredientsOutputSchema },
    prompt: `You are a professional chef. Based on the following ingredients, generate a recipe with a name, a list of ingredients with amounts, and step-by-step cooking instructions.

Ingredients:
{{#each ingredients}}
- {{this}}
{{/each}}`
});

const generateRecipeFromIngredientsFlow = ai.defineFlow({
    name: "generateRecipeFromIngredientsFlow",
    inputSchema: GenerateRecipeFromIngredientsInputSchema,
    outputSchema: GenerateRecipeFromIngredientsOutputSchema
}, async (input) => {
    const { output } = await generateRecipeFromIngredientsPrompt(input);
    return output!;
});


export async function generateRecipeFromIngredients(input: GenerateRecipeFromIngredientsInput): Promise<GenerateRecipeFromIngredientsOutput> {
  return generateRecipeFromIngredientsFlow(input);
}
