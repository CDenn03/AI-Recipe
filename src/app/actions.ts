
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
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  return `data:${file.type};base64,${buffer.toString("base64")}`;
};

export async function generateRecipeAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  console.log("generateRecipeAction: Started.");

  try {
    const validatedFields = imageSchema.safeParse({ image: formData.get("image") });

    if (!validatedFields.success) {
      const errorMessage = validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.";
      console.error("generateRecipeAction: Image validation failed.", errorMessage);
      return {
        success: false,
        message: errorMessage,
      };
    }

    const { image: imageFile } = validatedFields.data;
    console.log(`generateRecipeAction: Image validated successfully. Name: ${imageFile.name}, Size: ${imageFile.size}`);

    const photoDataUri = await toDataURL(imageFile);
    console.log("generateRecipeAction: Image converted to Data URI.");

    console.log("generateRecipeAction: Calling AI to detect ingredients...");
    const { isFood, ingredients } = await detectIngredientsFromImage({ photoDataUri });
    console.log(`generateRecipeAction: Ingredient detection complete. Is food: ${isFood}, Ingredients found: ${ingredients.length}`);

    let recipeData;
    let isFallback = false;

    if (isFood && ingredients.length > 0) {
      console.log("generateRecipeAction: Calling AI to generate recipe from ingredients:", ingredients);
      const generatedRecipe = await generateRecipeFromIngredients({ ingredients: ingredients as [string, ...string[]] });
      recipeData = {
        recipeName: generatedRecipe.recipeName,
        ingredients: generatedRecipe.ingredientsList,
        instructions: generatedRecipe.cookingInstructions,
      };
      console.log(`generateRecipeAction: Recipe generated: "${generatedRecipe.recipeName}"`);
    } else {
      console.log("generateRecipeAction: No food/ingredients detected. Generating fallback recipe.");
      isFallback = true;
      const fallbackRecipe = await generateFallbackRecipe();
      recipeData = {
        recipeName: fallbackRecipe.recipeName,
        ingredients: fallbackRecipe.ingredients,
        instructions: fallbackRecipe.instructions,
      };
      console.log(`generateRecipeAction: Fallback recipe generated: "${fallbackRecipe.recipeName}"`);
    }
    
    // Mock nutritional data
    const nutritionalInfo = {
      calories: Math.floor(Math.random() * 600) + 200,
      protein: Math.floor(Math.random() * 50) + 10,
      fat: Math.floor(Math.random() * 40) + 10,
      carbs: Math.floor(Math.random() * 80) + 20,
    };
    console.log("generateRecipeAction: Generated mock nutritional info.");

    const finalRecipe: Omit<Recipe, "id" | "createdAt"> = {
      ...recipeData,
      isFallback,
      nutritionalInfo,
      imageUrl: isFallback ? undefined : photoDataUri,
    };

    console.log("generateRecipeAction: Saving recipe to Firestore...");
    const recipeId = await addRecipe(finalRecipe);
    console.log(`generateRecipeAction: Recipe saved with ID: ${recipeId}`);

    return {
      success: true,
      message: "Recipe generated successfully!",
      recipeId,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    console.error("generateRecipeAction: An error occurred during the process.", error);
    return {
      success: false,
      message: `An unexpected error occurred. Please try again. ${errorMessage}`,
    };
  }
}
