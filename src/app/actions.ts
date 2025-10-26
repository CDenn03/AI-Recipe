
"use server";

import { z } from "zod";
import { generateRecipeFromImage } from "@/ai/flows/generate-recipe-from-image";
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
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  return `data:${file.type};base64,${buffer.toString("base64")}`;
};

export async function identifyFoodAction(_prevState: IdentifyFormState | null, formData: FormData): Promise<IdentifyFormState> {
  const serverLogs: string[] = ["identifyFoodAction: Started."];
  
  const image = formData.get("image");
  serverLogs.push(`Received image: ${image instanceof File ? image.name : "No file"}`);
  
  const validatedFields = imageSchema.safeParse({ image });
  serverLogs.push(`Validation result: ${JSON.stringify(validatedFields)}`);

  if (!validatedFields.success) {
    const errorMessage = validatedFields.error.flatten().fieldErrors.image?.[0] || "Invalid image.";
    serverLogs.push(`Image validation failed: ${errorMessage}`);
    return { success: false, message: errorMessage, logs: serverLogs };
  }
  
  const { image: imageFile } = validatedFields.data;
  
  let photoDataUri;
  try {
    serverLogs.push(`Converting file ${imageFile.name} to Data URI.`);
    photoDataUri = await toDataURL(imageFile);
    serverLogs.push("Data URI generated. Calling AI flow...");
    
    const { recipe, logs: flowLogs } = await generateRecipeFromImage({ photoDataUri });
    serverLogs.push(...flowLogs);
    serverLogs.push('AI flow completed.');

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
    serverLogs.push(`Action failed: ${errorMessage}`);
    console.error('identifyFoodAction: An error occurred during recipe generation:', {
      error,
      stack: error instanceof Error ? error.stack : undefined,
    });
    // Ensure logs are returned even on failure
    return { success: false, message: `Action failed: ${errorMessage}`, logs: serverLogs, imageUrl: photoDataUri };
  }
}
