"use server";

import { z } from "zod";
import { detectIngredientsFromImage } from "@/ai/flows/detect-ingredients-from-image";
import { generateRecipeFromIngredients } from "@/ai/flows/generate-recipe-from-ingredients";
import { generateFallbackRecipe } from "@/ai/flows/generate-fallback-recipe";
import { addRecipe } from "@/lib/firestore";
import type { Recipe } from "@/lib/types";

export interface FormState {
  success: boolean;
  message: string;
  recipeId?: string;
}

const imageSchema = z
  .instanceof(File)
  .refine((file) => file.size > 0, "Image is required.")
  .refine(
    (file) => file.size < 5 * 1024 * 1024, // 5MB
    "Image size must be less than 5MB."
  )
  .refine(
    (file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type),
    "Only .jpg, .png, and .webp formats are supported."
  );

const toDataURL = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    // This is not available in server environments, but the action runs on the server.
    // However, Next.js server actions can handle file conversions like this.
    // For this to work, we must convert the file to a buffer and then to base64.
    file.arrayBuffer().then(buffer => {
      const base64 = Buffer.from(buffer).toString('base64');
      resolve(`data:${file.type};base64,${base64}`);
    });
  });
};


export async function generateRecipeAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const validatedFields = imageSchema.safeParse(formData.get("image"));

  if (!validatedFields.success) {
    return {
      success: false,
      message: validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.",
    };
  }

  const imageFile = validatedFields.data;

  try {
    const photoDataUri = await toDataURL(imageFile);

    const { isFood, ingredients } = await detectIngredientsFromImage({ photoDataUri });

    let recipeData;
    let isFallback = false;

    if (isFood && ingredients.length > 0) {
      const generatedRecipe = await generateRecipeFromIngredients({ ingredients });
      recipeData = {
        recipeName: generatedRecipe.recipeName,
        ingredients: generatedRecipe.ingredientsList,
        instructions: generatedRecipe.cookingInstructions,
      };
    } else {
      const fallbackRecipe = await generateFallbackRecipe();
      recipeData = {
        recipeName: fallbackRecipe.recipeName,
        ingredients: fallbackRecipe.ingredients,
        instructions: fallbackRecipe.instructions,
      };
      isFallback = true;
    }
    
    // Mock nutritional data
    const nutritionalInfo = {
      calories: Math.floor(Math.random() * 600) + 200,
      protein: Math.floor(Math.random() * 50) + 10,
      fat: Math.floor(Math.random() * 40) + 10,
      carbs: Math.floor(Math.random() * 80) + 20,
    };

    const finalRecipe: Omit<Recipe, "id" | "createdAt"> = {
      ...recipeData,
      isFallback,
      nutritionalInfo,
      imageUrl: isFallback ? undefined : photoDataUri,
    };

    const recipeId = await addRecipe(finalRecipe);

    return {
      success: true,
      message: "Recipe generated successfully!",
      recipeId,
    };

  } catch (error) {
    console.error(error);
    return {
      success: false,
      message: "An unexpected error occurred. Please try again.",
    };
  }
}
