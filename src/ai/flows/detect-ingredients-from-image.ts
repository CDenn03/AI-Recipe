'use server';

/**
 * @fileOverview Detects ingredients from an image.
 *
 * - detectIngredientsFromImage - A function that handles the ingredient detection process.
 * - DetectIngredientsFromImageInput - The input type for the detectIngredientsFromImage function.
 * - DetectIngredientsFromImageOutput - The return type for the detectIngredientsFromImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectIngredientsFromImageInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of ingredients, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type DetectIngredientsFromImageInput = z.infer<typeof DetectIngredientsFromImageInputSchema>;

const DetectIngredientsFromImageOutputSchema = z.object({
  isFood: z.boolean().describe('Whether or not the image is food.'),
  ingredients: z.array(z.string()).describe('The ingredients detected in the image.'),
});
export type DetectIngredientsFromImageOutput = z.infer<typeof DetectIngredientsFromImageOutputSchema>;

export async function detectIngredientsFromImage(input: DetectIngredientsFromImageInput): Promise<DetectIngredientsFromImageOutput> {
  return detectIngredientsFromImageFlow(input);
}

const detectIngredientsFromImagePrompt = ai.definePrompt({
  name: 'detectIngredientsFromImagePrompt',
  input: {schema: DetectIngredientsFromImageInputSchema},
  output: {schema: DetectIngredientsFromImageOutputSchema},
  prompt: `You are an AI that detects ingredients from an image of food.

  Analyze the image and determine if it is food or not.  If it is food, list the ingredients in the image. Return isFood as true if the image is food, otherwise return false.

  Image: {{media url=photoDataUri}}`,
});

const detectIngredientsFromImageFlow = ai.defineFlow(
  {
    name: 'detectIngredientsFromImageFlow',
    inputSchema: DetectIngredientsFromImageInputSchema,
    outputSchema: DetectIngredientsFromImageOutputSchema,
  },
  async input => {
    const {output} = await detectIngredientsFromImagePrompt(input);
    return output!;
  }
);
