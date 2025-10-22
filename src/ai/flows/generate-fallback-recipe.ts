'use server';

/**
 * @fileOverview This flow generates a random dessert recipe when the uploaded image is not recognized as food.
 *
 * - generateFallbackRecipe - A function that generates a random dessert recipe.
 * - GenerateFallbackRecipeOutput - The return type for the generateFallbackRecipe function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateFallbackRecipeOutputSchema = z.object({
  recipeName: z.string().describe('The name of the dessert recipe.'),
  ingredients: z.string().describe('A list of ingredients for the dessert recipe.'),
  instructions: z.string().describe('Cooking instructions for the dessert recipe.'),
});
export type GenerateFallbackRecipeOutput = z.infer<typeof GenerateFallbackRecipeOutputSchema>;

export async function generateFallbackRecipe(): Promise<GenerateFallbackRecipeOutput> {
  return generateFallbackRecipeFlow();
}

const prompt = ai.definePrompt({
  name: 'generateFallbackRecipePrompt',
  output: {schema: GenerateFallbackRecipeOutputSchema},
  prompt: `You are a dessert chef. Generate a random dessert recipe, including the recipe name, a list of ingredients, and cooking instructions. Be creative and make it sound delicious! Format the output using the schema descriptions.`,
});

const generateFallbackRecipeFlow = ai.defineFlow(
  {
    name: 'generateFallbackRecipeFlow',
    outputSchema: GenerateFallbackRecipeOutputSchema,
  },
  async () => {
    const {output} = await prompt({});
    return output!;
  }
);
