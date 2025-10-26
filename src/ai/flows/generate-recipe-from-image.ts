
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

const NutritionalInfoSchema = z.object({
    servingSizeGrams: z.number().describe('The estimated serving size in grams for the nutritional information provided.'),
    calories: z.number().describe('Estimated calories per serving.'),
    protein: z.number().describe('Estimated grams of protein per serving.'),
    fat: z.number().describe('Estimated grams of fat per serving.'),
    carbs: z.number().describe('Estimated grams of carbohydrates per serving.'),
}).describe('Estimated nutritional information per serving.');

const RecipeSchema = z.object({
    recipeName: z.string().describe("The name of the generated recipe."),
    ingredients: z.array(z.string()).describe("A list of ingredients with amounts, where each ingredient is a string in the array."),
    instructions: z.array(z.string()).describe("Step-by-step cooking instructions, where each step is a string in the array."),
    nutritionalInfo: NutritionalInfoSchema,
});

const GenerateRecipeFromImageOutputSchema = RecipeSchema.extend({
    isFallback: z.boolean().describe("Whether the recipe is a fallback because no food was identified."),
});

export type GenerateRecipeFromImageOutput = z.infer<typeof GenerateRecipeFromImageOutputSchema>;

const identifyFoodPrompt = ai.definePrompt({
    name: "identifyFoodForRecipePrompt",
    input: { schema: GenerateRecipeFromImageInputSchema },
    output: { schema: z.object({
        isFood: z.boolean().describe("Whether or not the image contains food."),
        foodName: z.string().describe("The name of the food identified in the image. e.g. 'Pepperoni Pizza' or 'Caesar Salad'. If it is not food, this should be an empty string."),
    })},
    prompt: `Analyze the provided image and determine if it depicts a food dish. If it is a food dish, identify the name of the dish.

Image: {{media url=photoDataUri}}`
});

const generateRecipePrompt = ai.definePrompt({
    name: "generateRecipeForIdentifiedFoodPrompt",
    input: { schema: z.object({ foodName: z.string() }) },
    output: { schema: RecipeSchema },
    prompt: `You are a professional chef. Based on the following food name, generate a complete recipe.

    Follow these instructions precisely:
    1.  The recipe name must be the same as or very similar to the food name provided.
    2.  Provide a list of ingredients with amounts. Each ingredient must be a separate string in an array.
    3.  Provide step-by-step cooking instructions. Each step must be a separate string in an array.
    4.  Provide estimated nutritional information for a single serving, including the serving size in grams.

    Food Name: {{foodName}}`
});

const generateFallbackRecipePrompt = ai.definePrompt({
    name: "generateFallbackDessertPrompt",
    output: { schema: RecipeSchema },
    prompt: `You are a creative dessert chef. Generate a random but delicious dessert recipe.

    Follow these instructions precisely:
    1.  Create an appealing name for the dessert.
    2.  Provide a list of ingredients with amounts. Each ingredient must be a separate string in an array.
    3.  Provide step-by-step cooking instructions. Each step must be a separate string in an array.
    4.  Provide estimated nutritional information for a single serving, including the serving size in grams.
    
    Be creative and make it sound delicious!`
});


const generateRecipeFromImageFlow = ai.defineFlow(
    {
        name: "generateRecipeFromImageFlow",
        inputSchema: GenerateRecipeFromImageInputSchema,
        outputSchema: GenerateRecipeFromImageOutputSchema
    },
    async (input) => {
        let identificationResult;
        try {
            const { output } = await identifyFoodPrompt(input);
            identificationResult = output;
            console.log("Gemini Identification Response:", identificationResult);
        } catch (e) {
            console.error("Error in identifyFoodPrompt:", e);
            throw new Error("Failed to identify image from AI.");
        }


        if (identificationResult?.isFood && identificationResult?.foodName) {
            try {
                const { output: recipeResult } = await generateRecipePrompt({ foodName: identificationResult.foodName });
                console.log("Gemini Recipe Response:", recipeResult);

                if (!recipeResult) {
                    throw new Error("AI failed to generate a recipe for the identified food.");
                }
                return {
                    ...recipeResult,
                    isFallback: false,
                };
            } catch (e) {
                console.error("Error in generateRecipePrompt:", e);
                throw new Error("Failed to get recipe from AI.");
            }
        } else {
             try {
                const { output: fallbackResult } = await generateFallbackRecipePrompt();
                console.log("Gemini Fallback Response:", fallbackResult);

                if (!fallbackResult) {
                    throw new Error("AI failed to generate a fallback recipe.");
                }
                return {
                    ...fallbackResult,
                    isFallback: true,
                };
             } catch(e) {
                console.error("Error in generateFallbackRecipePrompt:", e);
                throw new Error("Failed to get fallback recipe from AI.");
             }
        }
    }
);

export async function generateRecipeFromImage(input: GenerateRecipeFromImageInput): Promise<GenerateRecipeFromImageOutput> {
    return generateRecipeFromImageFlow(input);
}
