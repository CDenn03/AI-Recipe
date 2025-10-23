
"use server";

import { z } from "zod";
import { ai } from "@/ai/genkit";

const IdentifyFoodFromImageInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a food dish, as a data URI that must include a MIME type and use Base64 encoding."
    ),
});

export type IdentifyFoodFromImageInput = z.infer<typeof IdentifyFoodFromImageInputSchema>;

const IdentifyFoodFromImageOutputSchema = z.object({
  isFood: z.boolean().describe("Whether or not the image contains food."),
  foodName: z.string().describe("The name of the food identified in the image. e.g. 'Pepperoni Pizza' or 'Caesar Salad'. If it is not food, this should be an empty string."),
  ingredients: z.string().describe("A comma-separated list of main ingredients for the identified food. If it is not food, this should be an empty string."),
});

export type IdentifyFoodFromImageOutput = z.infer<typeof IdentifyFoodFromImageOutputSchema>;


const identifyFoodFromImagePrompt = ai.definePrompt({
    name: "identifyFoodFromImagePrompt",
    input: { schema: IdentifyFoodFromImageInputSchema },
    output: { schema: IdentifyFoodFromImageOutputSchema },
    prompt: `Analyze the provided image and determine if it depicts a food dish. If it is a food dish, identify the name of the dish and list its primary ingredients. If the image is not food, return { "isFood": false, "foodName": "", "ingredients": "" }.

Image: {{media url=photoDataUri}}`
});

const identifyFoodFromImageFlow = ai.defineFlow(
    {
        name: "identifyFoodFromImageFlow",
        inputSchema: IdentifyFoodFromImageInputSchema,
        outputSchema: IdentifyFoodFromImageOutputSchema
    },
    async (input) => {
        const { output } = await identifyFoodFromImagePrompt(input);
        return output!;
    }
);

export async function identifyFoodFromImage(input: IdentifyFoodFromImageInput): Promise<IdentifyFoodFromImageOutput> {
    return identifyFoodFromImageFlow(input);
}
