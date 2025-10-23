
"use server";

import { z } from "zod";
import { identifyFoodFromImage } from "@/ai/flows/identify-food-from-image";
import { generateRecipeForFood } from "@/ai/flows/generate-recipe-for-food";
import { generateFallbackRecipe } from "@/ai/flows/generate-fallback-recipe";
import { addRecipe } from "@/lib/firestore";
import type { Recipe } from "@/lib/types";

// This state is now unused but kept for potential future use with a separate generation step.
export interface FormState {
  success: boolean;
  message: string;
  recipeId?: string;
  recipe?: Omit<Recipe, "id" | "createdAt">;
}

export type IdentifyFoodFromImageOutput = {
    isFood: boolean;
    foodName: string;
    ingredients: string;
};

export interface IdentifyFormState {
  success: boolean;
  message: string;
  result?: IdentifyFoodFromImageOutput & { message?: string };
  image?: string;
  recipe?: Omit<Recipe, "id" | "createdAt">;
}

const imageSchema = z.object({
  image: z
    .instanceof(File)
    .refine((file) => file.size > 0, "Image is required.")
    .refine(
      (file) => file.size < 5 * 1024 * 1024, // 5MB
      "Image size must be less than 5MB."
    )
    .refine(
      (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
      "Only .jpg, .png, and .webp formats are supported."
    )
});

const toDataURL = async (file: File): Promise<string> => {
  console.log(`toDataURL: Converting file ${file.name} (size: ${file.size}, type: ${file.type}) to Data URI.`);
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
  console.log("toDataURL: Data URI generated successfully.");
  return dataUri;
};

// This function is no longer called directly from the UI but is kept for potential future use.
export async function generateRecipeAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  console.log("generateRecipeAction: Started with formData:", Object.fromEntries(formData));

  try {
    const foodName = formData.get("foodName") as string;
    const ingredients = formData.get("ingredients") as string;
    const photoDataUri = formData.get("image") as string | undefined;

    let finalRecipe: Omit<Recipe, "id" | "createdAt">;

    if (!foodName) {
       const fallbackRecipe = await generateFallbackRecipe();
      const recipeData = {
        recipeName: fallbackRecipe.recipeName,
        ingredients: fallbackRecipe.ingredients,
        instructions: fallbackRecipe.instructions,
      };
      const nutritionalInfo = { calories: 0, protein: 0, fat: 0, carbs: 0 };
      finalRecipe = { 
        ...recipeData, 
        isFallback: true, 
        nutritionalInfo,
        imageUrl: photoDataUri,
      };
    } else {
      const generatedRecipe = await generateRecipeForFood({ foodName });
      
      const recipeData = {
        recipeName: generatedRecipe.recipeName,
        ingredients: generatedRecipe.ingredientsList,
        instructions: generatedRecipe.cookingInstructions,
      };
      
      const nutritionalInfo = {
        calories: Math.floor(Math.random() * 600) + 200,
        protein: Math.floor(Math.random() * 50) + 10,
        fat: Math.floor(Math.random() * 40) + 10,
        carbs: Math.floor(Math.random() * 80) + 20,
      };

      finalRecipe = {
        ...recipeData,
        isFallback: false,
        nutritionalInfo,
        imageUrl: photoDataUri,
      };
    }
    
    // Temporarily skip saving to the database
    const tempId = `temp-${Date.now()}`;
    console.log(`generateRecipeAction: Recipe for ${foodName} would be saved with id: ${tempId}`);
    
    return {
      success: true,
      message: "Recipe generated successfully (not saved)!",
      recipeId: tempId,
      recipe: finalRecipe,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    console.error("generateRecipeAction: An error occurred during the process:", {
      error,
      stack: error instanceof Error ? error.stack : undefined,
      formData: Object.fromEntries(formData),
    });
    return {
      success: false,
      message: `An unexpected error occurred. Please try again. ${errorMessage}`,
    };
  }
}

export async function identifyFoodAction(prevState: IdentifyFormState | null, formData: FormData): Promise<IdentifyFormState> {
  console.log('identifyFoodAction: Started with formData:', Object.fromEntries(formData));
  try {
    const validatedFields = imageSchema.safeParse({ image: formData.get("image") });

    if (!validatedFields.success) {
      const errorMessage = validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.";
      console.error("identifyFoodAction: Image validation failed:", errorMessage, validatedFields.error);
      return { success: false, message: errorMessage };
    }

    const { image: imageFile } = validatedFields.data;
    const photoDataUri = await toDataURL(imageFile);

    const identificationResult = await identifyFoodFromImage({ photoDataUri });
    
    let finalRecipe: Omit<Recipe, "id" | "createdAt"> | undefined = undefined;

    if (identificationResult.isFood && identificationResult.foodName) {
      // Food identified, now generate the recipe in the same action.
      console.log(`Food identified: ${identificationResult.foodName}. Generating recipe...`);
      const generatedRecipe = await generateRecipeForFood({ foodName: identificationResult.foodName });
      
      const recipeData = {
        recipeName: generatedRecipe.recipeName,
        ingredients: generatedRecipe.ingredientsList,
        instructions: generatedRecipe.cookingInstructions,
      };
      
      const nutritionalInfo = {
        calories: Math.floor(Math.random() * 600) + 200,
        protein: Math.floor(Math.random() * 50) + 10,
        fat: Math.floor(Math.random() * 40) + 10,
        carbs: Math.floor(Math.random() * 80) + 20,
      };

      finalRecipe = {
        ...recipeData,
        isFallback: false,
        nutritionalInfo,
        imageUrl: photoDataUri,
      };

      // Don't save to database for now
      console.log("Generated Recipe (not saved):", finalRecipe);

      return { 
        success: true, 
        message: "Recipe generated successfully!", 
        result: identificationResult, 
        image: photoDataUri,
        recipe: finalRecipe
      };

    } else {
      // No food identified, generate a fallback recipe.
      console.log("No food identified. Generating fallback recipe...");
      const fallbackRecipe = await generateFallbackRecipe();
      const recipeData = {
        recipeName: fallbackRecipe.recipeName,
        ingredients: fallbackRecipe.ingredients,
        instructions: fallbackRecipe.instructions,
      };
      const nutritionalInfo = { calories: 0, protein: 0, fat: 0, carbs: 0 };
      finalRecipe = { 
        ...recipeData, 
        isFallback: true, 
        nutritionalInfo,
        imageUrl: photoDataUri,
      };

      // Don't save to database for now
      console.log("Generated Fallback Recipe (not saved):", finalRecipe);
      
      return { 
        success: true, 
        message: "No food was identified, but here's a fallback recipe.", 
        result: { ...identificationResult, message: "No food was identified in the image."}, 
        image: photoDataUri,
        recipe: finalRecipe
      };
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    console.error('identifyFoodAction: An error occurred:', {
      error,
      stack: error instanceof Error ? error.stack : undefined,
      formData: Object.fromEntries(formData),
    });
    return { success: false, message: `Action failed: ${errorMessage}` };
  }
}
