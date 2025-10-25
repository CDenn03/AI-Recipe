
"use server";

import { z } from "zod";
import { ai } from "@/ai/genkit";

const GenerateRecipeFromImageInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a food dish, as a data URI that must include a MIME type and use Base64 encoding."
    ),
});

export type GenerateRecipeFromImageInput = z.infer<typeof GenerateRecipeFromImageInputSchema>;


const GenerateRecipeFromImageOutputSchema = z.object({
    recipeName: z.string().describe("The name of the generated recipe."),
    ingredients: z.string().describe("A list of ingredients with amounts needed for the recipe."),
    instructions: z.string().describe("Step-by-step cooking instructions for the recipe."),
    isFallback: z.boolean().describe("Whether the recipe is a fallback because no food was identified."),
    nutritionalInfo: z.object({
        calories: z.number().describe('Estimated calories per serving.'),
        protein: z.number().describe('Estimated grams of protein per serving.'),
        fat: z.number().describe('Estimated grams of fat per serving.'),
        carbs: z.number().describe('Estimated grams of carbohydrates per serving.'),
    }).describe('Estimated nutritional information per serving.'),
});

export type GenerateRecipeFromImageOutput = z.infer<typeof GenerateRecipeFromImageOutputSchema>;

const identifyFoodPrompt = ai.definePrompt({
    name: "identifyFoodForRecipePrompt",
    model: 'gemini-pro',
    input: { schema: GenerateRecipeFromImageInputSchema },
    output: { schema: z.object({
        isFood: z.boolean().describe("Whether or not the image contains food."),
        foodName: z.string().describe("The name of the food identified in the image. e.g. 'Pepperoni Pizza' or 'Caesar Salad'. If it is not food, this should be an empty string."),
    })},
    prompt: `Analyze the provided image and determine if it depicts a food dish. If it is a food dish, identify the name of the dish.

Image: {{media url=photoDataUri}}`
});

const RecipeSchema = z.object({
    recipeName: z.string().describe("The name of the generated recipe."),
    ingredients: z.string().describe("A list of ingredients with amounts needed for the recipe."),
    instructions: z.string().describe("Step-by-step cooking instructions for the recipe."),
    nutritionalInfo: z.object({
        calories: z.number().describe('Estimated calories per serving.'),
        protein: z.number().describe('Estimated grams of protein per serving.'),
        fat: z.number().describe('Estimated grams of fat per serving.'),
        carbs: z.number().describe('Estimated grams of carbohydrates per serving.'),
    }).describe('Estimated nutritional information per serving.'),
});


const generateRecipePrompt = ai.definePrompt({
    name: "generateRecipeForIdentifiedFoodPrompt",
    model: 'gemini-pro',
    input: { schema: z.object({ foodName: z.string() }) },
    output: { schema: RecipeSchema },
    prompt: `You are a professional chef. Based on the following food name, generate a recipe with a name, a list of ingredients with amounts, step-by-step cooking instructions, and estimated nutritional information (calories, protein, fat, carbs). The generated recipe name should be the same as or very similar to the food name provided.

Food Name: {{foodName}}`
});

const generateFallbackRecipePrompt = ai.definePrompt({
    name: "generateFallbackDessertPrompt",
    model: 'gemini-pro',
    output: { schema: RecipeSchema },
    prompt: `You are a dessert chef. Generate a random dessert recipe, including the recipe name, a list of ingredients, cooking instructions, and estimated nutritional information (calories, protein, fat, carbs). Be creative and make it sound delicious!`
});


const generateRecipeFromImageFlow = ai.defineFlow(
    {
        name: "generateRecipeFromImageFlow",
        inputSchema: GenerateRecipeFromImageInputSchema,
        outputSchema: GenerateRecipeFromImageOutputSchema
    },
    async (input) => {
        const { output: identificationResult } = await identifyFoodPrompt(input);

        if (identificationResult?.isFood && identificationResult?.foodName) {
            const { output: recipeResult } = await generateRecipePrompt({ foodName: identificationResult.foodName });
            if (!recipeResult) {
                throw new Error("Failed to generate recipe for identified food.");
            }
            return {
                ...recipeResult,
                isFallback: false,
            };
        } else {
            const { output: fallbackResult } = await generateFallbackRecipePrompt();
            if (!fallbackResult) {
                throw new Error("Failed to generate fallback recipe.");
            }
            return {
                ...fallbackResult,
                isFallback: true,
            };
        }
    }
);

export async function generateRecipeFromImage(input: GenerateRecipeFromImageInput): Promise<GenerateRecipeFromImageOutput> {
    return generateRecipeFromImageFlow(input);
}
