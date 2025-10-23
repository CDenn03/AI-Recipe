"use server";

import { z } from "zod";
import { identifyFoodFromImage } from "@/ai/flows/identify-food-from-image";
import { generateRecipeForFood } from "@/ai/flows/generate-recipe-for-food";
import { generateFallbackRecipe } from "@/ai/flows/generate-fallback-recipe";
import type { Recipe } from "@/lib/types";
import { ai } from "@/ai/genkit";

export interface FormState {
  success: boolean;
  message: string;
  recipeId?: string;
  recipe?: Recipe;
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

export async function generateRecipeAction(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  console.log("generateRecipeAction: Started with formData:", Object.fromEntries(formData));

  try {
    const foodName = formData.get("foodName") as string;
    console.log("generateRecipeAction: Food name from formData:", foodName);
    
    // Validate image file if present
    const imageFile = formData.get("image") as File | null;
    let photoDataUri: string | undefined = undefined;
    if (imageFile && imageFile.size > 0) {
      console.log(`generateRecipeAction: Processing image file: ${imageFile.name}, size: ${imageFile.size}, type: ${imageFile.type}`);
      const validatedFields = imageSchema.safeParse({ image: imageFile });
      if (!validatedFields.success) {
        const errorMessage = validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.";
        console.error("generateRecipeAction: Image validation failed:", errorMessage, validatedFields.error);
        return { success: false, message: errorMessage };
      }
      photoDataUri = await toDataURL(imageFile);
      console.log("generateRecipeAction: Image converted to Data URI:", photoDataUri.slice(0, 50) + "...");
    } else {
      console.log("generateRecipeAction: No image file provided.");
    }

    const createdAt: string = new Date().toISOString();
    console.log("generateRecipeAction: Generated ISO timestamp for createdAt:", createdAt);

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
      const finalRecipe: Omit<Recipe, "id"> = { 
        ...recipeData, 
        isFallback: true, 
        nutritionalInfo, 
        createdAt,
        imageUrl: photoDataUri,
      };
      console.log("generateRecipeAction: Fallback recipe data prepared:", finalRecipe);

      // Temporarily skip saving to Firestore to test if database is the issue
      const recipeId = `fallback-${Date.now()}`; // Mock ID for testing
      console.log("generateRecipeAction: Skipping Firestore save, using mock recipeId:", recipeId);

      return { 
        success: true, 
        message: "Fallback recipe generated.", 
        recipeId, 
        recipe: { ...finalRecipe, id: recipeId } 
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

    const finalRecipe: Omit<Recipe, "id"> = {
      ...recipeData,
      isFallback: false,
      nutritionalInfo,
      imageUrl: photoDataUri,
      createdAt,
    };
    console.log("generateRecipeAction: Final recipe data prepared:", finalRecipe);

    // Temporarily skip saving to Firestore to test if database is the issue
    const recipeId = `recipe-${Date.now()}`; // Mock ID for testing
    console.log("generateRecipeAction: Skipping Firestore save, using mock recipeId:", recipeId);

    return {
      success: true,
      message: "Recipe generated successfully!",
      recipeId,
      recipe: { ...finalRecipe, id: recipeId },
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

export async function identifyFoodAction(formData: FormData): Promise<{ success: boolean; message: string; foodName?: string; ingredients?: string; }> {
  console.log('identifyFoodAction: Started with formData:', Object.fromEntries(formData));
  try {
    const validatedFields = imageSchema.safeParse({ image: formData.get("image") });

    if (!validatedFields.success) {
      const errorMessage = validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.";
      console.error("identifyFoodAction: Image validation failed:", errorMessage, validatedFields.error);
      return { success: false, message: errorMessage };
    }

    const { image: imageFile } = validatedFields.data;
    console.log(`identifyFoodAction: Validated image file: ${imageFile.name}, size: ${imageFile.size}, type: ${imageFile.type}`);
    const photoDataUri = await toDataURL(imageFile);
    console.log("identifyFoodAction: Image converted to Data URI:", photoDataUri.slice(0, 50) + "...");

    console.log("identifyFoodAction: Calling AI to identify food...");
    const { isFood, foodName, ingredients } = await identifyFoodFromImage({ photoDataUri });
    console.log(`identifyFoodAction: Food identification complete. Is food: ${isFood}, Food name: ${foodName}, Ingredients: ${ingredients}`);
    
    if (isFood && foodName) {
      return { success: true, message: "Food identified successfully!", foodName, ingredients };
    } else {
      return { success: true, message: "No food was identified in the image." };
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