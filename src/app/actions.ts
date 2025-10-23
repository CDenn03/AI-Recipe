
"use server";

import { z } from "zod";
import { identifyFoodFromImage } from "@/ai/flows/identify-food-from-image";
import { generateRecipeForFood } from "@/ai/flows/generate-recipe-for-food";
import { generateFallbackRecipe } from "@/ai/flows/generate-fallback-recipe";
import { addRecipe } from "@/lib/firestore";
import type { Recipe } from "@/lib/types";
import { ai } from "@/ai/genkit";
import { serverTimestamp, FieldValue } from "firebase/firestore";

export interface FormState {
  success: boolean;
  message: string;
  recipeId?: string;
  recipe?: Omit<Recipe, "createdAt"> & { createdAt: null }; // Ensure createdAt is serializable
}

const dataUriSchema = z.string().refine(
  (val) => val.startsWith('data:image/'),
  { message: "Invalid image data URI" }
);

export async function generateRecipeAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  console.log("generateRecipeAction: Started with formData:", Object.fromEntries(formData));

  try {
    const foodName = formData.get("foodName") as string;
    const photoDataUri = formData.get("photoDataUri") as string | undefined;

    console.log("generateRecipeAction: Food name from formData:", foodName);
    
    if (photoDataUri) {
      const validatedDataUri = dataUriSchema.safeParse(photoDataUri);
      if (!validatedDataUri.success) {
        const errorMessage = "Invalid image data provided.";
        console.error("generateRecipeAction: Image validation failed:", errorMessage, validatedDataUri.error);
        return { success: false, message: errorMessage };
      }
    }
    
    if (!foodName) {
      console.log("generateRecipeAction: No food name provided, generating fallback recipe.");
      const fallbackRecipe = await generateFallbackRecipe();
      console.log("generateRecipeAction: Fallback recipe generated:", fallbackRecipe);
      const recipeData = {
        recipeName: fallbackRecipe.recipeName,
        ingredients: fallbackRecipe.ingredients,
        instructions: fallbackRecipe.instructions,
      };
      const nutritionalInfo = { calories: 0, protein: 0, fat: 0, carbs: 0 };
      const finalRecipe: Omit<Recipe, "id" | "createdAt"> = { 
        ...recipeData, 
        isFallback: true, 
        nutritionalInfo, 
        imageUrl: photoDataUri,
      };
      console.log("generateRecipeAction: Fallback recipe data prepared:", finalRecipe);

      const recipeId = `fallback-${Date.now()}`;
      return { 
        success: true, 
        message: "Fallback recipe generated (not saved).", 
        recipeId, 
        recipe: { ...finalRecipe, id: recipeId, createdAt: null } 
      };
    }

    console.log("generateRecipeAction: Calling AI to generate recipe for food:", foodName);
    const generatedRecipe = await generateRecipeForFood({ foodName });
    console.log(`generateRecipeAction: Recipe generated:`, generatedRecipe);
    
    const recipeData = {
      recipeName: generatedRecipe.recipeName,
      ingredients: generatedRecipe.ingredientsList,
      instructions: generatedRecipe.cookingInstructions,
    };
    console.log("generateRecipeAction: Recipe data prepared:", recipeData);
    
    const nutritionalInfo = {
      calories: Math.floor(Math.random() * 600) + 200,
      protein: Math.floor(Math.random() * 50) + 10,
      fat: Math.floor(Math.random() * 40) + 10,
      carbs: Math.floor(Math.random() * 80) + 20,
    };
    console.log("generateRecipeAction: Generated mock nutritional info:", nutritionalInfo);

    const finalRecipe: Omit<Recipe, "id" | "createdAt"> = {
      ...recipeData,
      isFallback: false,
      nutritionalInfo,
      imageUrl: photoDataUri,
    };
    console.log("generateRecipeAction: Final recipe data prepared:", finalRecipe);

    // Bypassing Firestore for debugging
    console.log("generateRecipeAction: Skipping addRecipe for debugging.");
    const recipeId = `temp-${Date.now()}`;
    // const recipeId = await addRecipe({ ...finalRecipe, createdAt: serverTimestamp() });

    return {
      success: true,
      message: "Recipe generated successfully (not saved)!",
      recipeId,
      recipe: { ...finalRecipe, id: recipeId, createdAt: null },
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

export async function testConnectionAction(): Promise<{ success: boolean; message: string; }> {
  console.log('testConnectionAction: Started.');
  try {
    const { text } = await ai.generate({
      prompt: 'Explain how AI works in one short sentence.',
    });

    console.log('testConnectionAction: AI response received:', text);
    return {
      success: true,
      message: text,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    console.error('testConnectionAction: An error occurred:', {
      error,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return {
      success: false,
      message: `Connection test failed: ${errorMessage}`,
    };
  }
}

const imageFileSchema = z.object({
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

export async function identifyFoodAction(formData: FormData): Promise<{ success: boolean; message: string; foodName?: string; ingredients?: string; photoDataUri?: string; }> {
  console.log('identifyFoodAction: Started with formData:', Object.fromEntries(formData));
  try {
    const photoDataUriFromForm = formData.get("photoDataUri") as string | null;

    if (!photoDataUriFromForm) {
      return { success: false, message: "No image data provided." };
    }

    console.log("identifyFoodAction: Image data URI found:", photoDataUriFromForm.slice(0, 50) + "...");
    const photoDataUri = photoDataUriFromForm;

    console.log("identifyFoodAction: Calling AI to identify food...");
    const { isFood, foodName, ingredients } = await identifyFoodFromImage({ photoDataUri });
    console.log(`identifyFoodAction: Food identification complete. Is food: ${isFood}, Food name: ${foodName}, Ingredients: ${ingredients}`);
    
    if (isFood && foodName) {
      return { success: true, message: "Food identified successfully!", foodName, ingredients, photoDataUri };
    } else {
      return { success: true, message: "No food was identified in the image.", photoDataUri };
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    console.error('identifyFoodAction: An error occurred:', {
      error,
      stack: error instanceof Error ? error.stack : undefined,
      formData: Object.fromEntries(formData),
    });
    return { success: false, message: `Identification failed: ${errorMessage}` };
  }
}
