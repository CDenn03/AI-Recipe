
"use server";

import { z } from "zod";
import { ai } from "@/ai/genkit";
import type { IdentifyFormState } from "@/lib/types";

const imageSchema = z.object({
  image: z
    .instanceof(File)
    .refine((file) => file.size > 0, "Image is required.")
    .refine(
      (file) => file.size < 5 * 1024 * 1024, 
      "Image size must be less than 5MB."
    )
    .refine(
      (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
      "Only .jpg, .png, and .webp formats are supported."
    )
});

const toDataURL = async (file: File): Promise<string> => {
  console.log(`toDataURL: Converting file ${file.name} (size: ${file.size}, type: ${file.type})`); // Server log
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  return `data:${file.type};base64,${buffer.toString("base64")}`;
};

export async function identifyFoodAction(_prevState: IdentifyFormState | null, formData: FormData): Promise<IdentifyFormState> {
  const serverLogs: string[] = ["identifyFoodAction: Started."];
  const startTime = Date.now();

  try {
    serverLogs.push(`Received form data with keys: ${Array.from(formData.keys()).join(', ')}`);
    
    const validatedFields = imageSchema.safeParse({ image: formData.get("image") });
    serverLogs.push(`Image validation performed. Success: ${validatedFields.success}`);

    if (!validatedFields.success) {
      const errorMessage = validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.";
      serverLogs.push(`Image validation failed: ${errorMessage}`);
      return { success: false, message: errorMessage, logs: serverLogs };
    }
    
    const { image: imageFile } = validatedFields.data;
    serverLogs.push(`Image file validated: ${imageFile.name}, size: ${imageFile.size}`);
    
    const photoDataUri = await toDataURL(imageFile);
    serverLogs.push("Image converted to Data URI.");
    
    serverLogs.push("Calling AI flow 'generateRecipeFromImage'...");
    const { recipe, logs: flowLogs } = await generateRecipeFromImage({ photoDataUri });
    serverLogs.push(...flowLogs.map(log => `[AI Flow] ${log}`));
    serverLogs.push(`AI flow completed in ${Date.now() - startTime}ms.`);

    const message = recipe.isFallback
      ? "No food was identified, but here's a fallback recipe."
      : "Recipe generated successfully!";

    return {
      success: true,
      message,
      recipe: { ...recipe, imageUrl: photoDataUri },
      imageUrl: photoDataUri,
      logs: serverLogs,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    const errorStack = error instanceof Error ? error.stack : "No stack trace available.";
    serverLogs.push(`Action failed: ${errorMessage}`);
    serverLogs.push(`Stack trace: ${errorStack}`);
    console.error('identifyFoodAction: Top-level error caught:', error);
    
    // GUARANTEE that logs are returned to the client on failure
    return { success: false, message: `Action failed: ${errorMessage}`, logs: serverLogs };
  }
}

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

const GenerateRecipeFromImageOutputSchema = z.object({
  recipe: RecipeSchema.extend({
    isFallback: z.boolean().describe("Whether the recipe is a fallback because no food was identified."),
  }),
  logs: z.array(z.string()),
});

export type GenerateRecipeFromImageOutput = z.infer<typeof GenerateRecipeFromImageOutputSchema>;

const IdentifyOutputSchema = z.object({
  isFood: z.boolean().optional().default(false),
  foodName: z.string().optional().default(""),
});

const identifyFoodPrompt = ai.definePrompt({
  name: "identifyFoodForRecipePrompt",
  input: { schema: GenerateRecipeFromImageInputSchema },
  output: { schema: IdentifyOutputSchema },
  prompt: `Analyze the provided image and determine if it depicts a food dish. If it is a food dish, identify the name of the dish.

Image: {{media url=photoDataUri}}`
});

const generateRecipePrompt = ai.definePrompt({
  name: "generateRecipeForIdentifiedFoodPrompt",
  input: { schema: z.object({ foodName: z.string() }) },
  output: { schema: RecipeSchema },
  prompt: `You are a professional chef. Based on the following food name, generate a complete recipe.

  Follow these instructions precisely:
  1. The recipe name must be the same as or very similar to the food name provided.
  2. Provide a list of ingredients with amounts. Each ingredient must be a separate string in an array.
  3. Provide step-by-step cooking instructions. Each step must be a separate string in an array.
  4. Provide estimated nutritional information for a single serving, including the serving size in grams.

  Food Name: {{foodName}}`
});

const generateFallbackRecipePrompt = ai.definePrompt({
  name: "generateFallbackDessertPrompt",
  output: { schema: RecipeSchema },
  prompt: `You are a creative dessert chef. Generate a random but delicious dessert recipe.

  Follow these instructions precisely:
  1. Create an appealing name for the dessert.
  2. Provide a list of ingredients with amounts. Each ingredient must be a separate string in an array.
  3. Provide step-by-step cooking instructions. Each step must be a separate string in an array.
  4. Provide estimated nutritional information for a single serving, including the serving size in grams.
  
  Be creative and make it sound delicious!`
});

const generateRecipeFromImageFlow = ai.defineFlow(
  {
    name: "generateRecipeFromImageFlow",
    inputSchema: GenerateRecipeFromImageInputSchema,
    outputSchema: GenerateRecipeFromImageOutputSchema
  },
  async (input) => {
    const logs: string[] = ["AI Flow Started."];
    
    // Step 1: Identify food from the image
    let identificationResult;
    try {
      logs.push(`Calling 'identifyFoodPrompt' to analyze image.`);
      const promptResult = await identifyFoodPrompt(input);
      identificationResult = promptResult.output;
      logs.push(`'identifyFoodPrompt' response: ${JSON.stringify(identificationResult)}`);
      if (!identificationResult) {
        throw new Error("'identifyFoodPrompt' returned a null or undefined output.");
      }
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : String(e);
      logs.push(`ERROR during food identification: ${errorMessage}`);
      console.error("AI Flow Error in 'identifyFoodPrompt':", e);
      throw new Error(`Failed to identify image from AI: ${errorMessage}`);
    }

    // Step 2: Decide whether to generate a main recipe or a fallback
    if (identificationResult.isFood && identificationResult.foodName) {
      // Path A: Food identified, generate main recipe
      try {
        logs.push(`Identified food: "${identificationResult.foodName}". Calling 'generateRecipePrompt'.`);
        const { output: recipeResult } = await generateRecipePrompt({ foodName: identificationResult.foodName });
        logs.push(`'generateRecipePrompt' response: ${JSON.stringify(recipeResult)}`);

        if (!recipeResult) {
          throw new Error("AI failed to generate a recipe for the identified food (null response).");
        }
        return {
          recipe: { ...recipeResult, isFallback: false },
          logs,
        };
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        logs.push(`ERROR generating main recipe: ${errorMessage}`);
        console.error("AI Flow Error in 'generateRecipePrompt':", e);
        throw new Error(`Failed to get recipe from AI: ${errorMessage}`);
      }
    } else {
      // Path B: No food identified, generate fallback recipe
      try {
        logs.push("No food identified or name is missing. Calling 'generateFallbackRecipePrompt'.");
        const { output: fallbackResult } = await generateFallbackRecipePrompt();
        logs.push(`'generateFallbackRecipePrompt' response: ${JSON.stringify(fallbackResult)}`);

        if (!fallbackResult) {
          throw new Error("AI failed to generate a fallback recipe (null response).");
        }
        return {
          recipe: { ...fallbackResult, isFallback: true },
          logs,
        };
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        logs.push(`ERROR generating fallback recipe: ${errorMessage}`);
        console.error("AI Flow Error in 'generateFallbackRecipePrompt':", e);
        throw new Error(`Failed to get fallback recipe from AI: ${errorMessage}`);
      }
    }
  }
);

export async function generateRecipeFromImage(input: GenerateRecipeFromImageInput): Promise<GenerateRecipeFromImageOutput> {
  return generateRecipeFromImageFlow(input);
}

    