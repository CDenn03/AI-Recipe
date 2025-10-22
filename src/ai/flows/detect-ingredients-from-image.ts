
"use server";

import { z } from "zod";
import { ai } from "@/ai/genkit";

const DetectIngredientsFromImageInputSchema = z.object({
  photoDataUri: z
    .string()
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


const detectIngredientsFromImagePrompt = ai.definePrompt({
    name: "detectIngredientsFromImagePrompt",
    input: { schema: DetectIngredientsFromImageInputSchema },
    output: { schema: DetectIngredientsFromImageOutputSchema },
    prompt: `Analyze the provided image and determine if it depicts food. If it is food, list the ingredients visible in the image. If the image is not food, return { "isFood": false, "ingredients": [] }.

Image: {{media url=photoDataUri}}`
});

const detectIngredientsFromImageFlow = ai.defineFlow(
    {
        name: "detectIngredientsFromImageFlow",
        inputSchema: DetectIngredientsFromImageInputSchema,
        outputSchema: DetectIngredientsFromImageOutputSchema
    },
    async (input) => {
        const { output } = await detectIngredientsFromImagePrompt(input);
        return output!;
    }
);

export async function detectIngredientsFromImage(input: DetectIngredientsFromImageInput): Promise<DetectIngredientsFromImageOutput> {
    return detectIngredientsFromImageFlow(input);
}
