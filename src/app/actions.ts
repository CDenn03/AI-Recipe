
"use server";

import { z } from "zod";
import { identifyFoodFromImage } from "@/ai/flows/identify-food-from-image";
import { generateRecipeForFood } from "@/ai/flows/generate-recipe-for-food";
import { generateFallbackRecipe } from "@/ai/flows/generate-fallback-recipe";
import { addRecipe } from "@/lib/firestore";
import type { Recipe } from "@/lib/types";
import { ai } from "@/ai/genkit";
import { serverTimestamp, FieldValue } from "firebase/firestore";
import { redirect } from 'next/navigation';

export interface FormState {
  success: boolean;
  message: string;
  recipeId?: string;
}

const dataUriSchema = z.string().refine(
  (val) => val.startsWith('data:image/'),
  { message: "Invalid image data URI" }
);

export async function generateRecipeAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  console.log("generateRecipeAction: Started");

  try {
    const photoDataUri = formData.get("photoDataUri") as string | null;

    if (!photoDataUri) {
      const errorMessage = "No image data provided.";
      console.error(`generateRecipeAction: ${errorMessage}`);
      return { success: false, message: errorMessage };
    }

    const validatedDataUri = dataUriSchema.safeParse(photoDataUri);
    if (!validatedDataUri.success) {
      const errorMessage = "Invalid image data provided.";
      console.error("generateRecipeAction: Image validation failed:", errorMessage, validatedDataUri.error);
      return { success: false, message: errorMessage };
    }

    console.log("generateRecipeAction: Calling AI to identify food...");
    const identification = await identifyFoodFromImage({ photoDataUri });
    console.log(`generateRecipeAction: Food identification complete. Is food: ${identification.isFood}`);

    let finalRecipe: Omit<Recipe, "id" | "createdAt">;

    if (identification.isFood && identification.foodName) {
      console.log("generateRecipeAction: Calling AI to generate recipe for food:", identification.foodName);
      const generatedRecipe = await generateRecipeForFood({ foodName: identification.foodName });
      
      finalRecipe = {
        recipeName: generatedRecipe.recipeName,
        ingredients: generatedRecipe.ingredientsList,
        instructions: generatedRecipe.cookingInstructions,
        isFallback: false,
        nutritionalInfo: {
          calories: Math.floor(Math.random() * 600) + 200,
          protein: Math.floor(Math.random() * 50) + 10,
          fat: Math.floor(Math.random() * 40) + 10,
          carbs: Math.floor(Math.random() * 80) + 20,
        },
        imageUrl: photoDataUri,
      };
      console.log("generateRecipeAction: Final recipe data prepared:", finalRecipe);
    } else {
      console.log("generateRecipeAction: No food identified, generating fallback recipe.");
      const fallbackRecipe = await generateFallbackRecipe();
      
      finalRecipe = {
        recipeName: fallbackRecipe.recipeName,
        ingredients: fallbackRecipe.ingredients,
        instructions: fallbackRecipe.instructions,
        isFallback: true,
        nutritionalInfo: { calories: 0, protein: 0, fat: 0, carbs: 0 },
        imageUrl: photoDataUri,
      };
      console.log("generateRecipeAction: Fallback recipe data prepared:", finalRecipe);
    }
    
    console.log("generateRecipeAction: Adding recipe to Firestore.");
    const recipeId = await addRecipe({ ...finalRecipe, createdAt: serverTimestamp() });
    
    // Redirect will be handled on the client after state update
    return {
      success: true,
      message: "Recipe generated successfully!",
      recipeId: recipeId,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    console.error("generateRecipeAction: An error occurred during the process:", {
      error,
      stack: error instanceof Error ? error.stack : undefined,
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
