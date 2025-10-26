
"use server";

import { z } from "zod";
import { generateRecipeFromImage } from "@/ai/flows/generate-recipe-from-image";
import type { IdentifyFormState } from "@/lib/types";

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

export async function identifyFoodAction(_prevState: IdentifyFormState | null, formData: FormData): Promise<IdentifyFormState> {
  console.log('identifyFoodAction: Started with formData:', Object.fromEntries(formData));
  
  const validatedFields = imageSchema.safeParse({ image: formData.get("image") });

  if (!validatedFields.success) {
    const errorMessage = validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.";
    console.error("identifyFoodAction: Image validation failed:", errorMessage, validatedFields.error);
    return { success: false, message: errorMessage };
  }
  
  const { image: imageFile } = validatedFields.data;
  
  try {
    const photoDataUri = await toDataURL(imageFile);
    const recipeResult = await generateRecipeFromImage({ photoDataUri });

    console.log('identifyFoodAction: AI Recipe Result:', recipeResult);

    const message = recipeResult.isFallback
      ? "No food was identified, but here's a fallback recipe."
      : "Recipe generated successfully!";

    return {
      success: true,
      message,
      recipe: { ...recipeResult, imageUrl: photoDataUri },
      imageUrl: photoDataUri,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
    console.error('identifyFoodAction: An error occurred during recipe generation:', {
      error,
      stack: error instanceof Error ? error.stack : undefined,
    });
    return { success: false, message: `Action failed: ${errorMessage}` };
  }
}
