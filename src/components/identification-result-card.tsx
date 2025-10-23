"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useActionState } from "react";
import { generateRecipeAction, type IdentifyFormState, type FormState } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "./ui/button";

export function LoadingSpinner() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="animate-spin"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function GenerateRecipeButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? <LoadingSpinner /> : "Generate Recipe"}
    </Button>
  );
}


type IdentificationResultCardProps = {
  result: NonNullable<IdentifyFormState['result']>;
  imagePreview?: string;
};

export function IdentificationResultCard({ result, imagePreview }: IdentificationResultCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  
  const initialState: FormState = {
    success: false,
    message: ""
  };
  
  const [state, formAction] = useActionState(generateRecipeAction, initialState);

  useEffect(() => {
    if (state.success && state.recipeId) {
      if (state.recipeId.startsWith('temp-')) {
        // Since we are not saving, we can't redirect to a page with an ID.
        // For debugging, we can log the recipe to the console.
        console.log("Generated Recipe (not saved):", state.recipe);
        toast({
            title: "Recipe Generated (Debug)!",
            description: "Check the console for the recipe details.",
        });
        // In a real scenario, you might store the recipe in local state to display it.
        // For now, we'll stop the loading spinner and show a success message.
      } else {
        toast({
            title: "Recipe Generated!",
            description: "Redirecting you to your new recipe...",
        });
        router.push(`/recipe/${state.recipeId}`);
      }
    } else if (!state.success && state.message) {
        toast({
            variant: "destructive",
            title: "Generation Failed",
            description: state.message,
        });
    }
  }, [state, router, toast]);


  const parseIngredients = (ingredients: string) => {
    if (!ingredients) return [];
    return ingredients.split(",").map((item) => item.trim()).filter(Boolean);
  };

  const isFailed = !result.foodName;

  return (
    <Card className={`w-full max-w-2xl mt-8 animate-fade-in-up ${isFailed ? 'border-destructive bg-destructive/10' : ''}`}>
      <CardHeader>
        <CardTitle className={`flex items-center gap-2 ${isFailed ? 'text-destructive' : ''}`}>
          {isFailed && <AlertCircle />}
          {isFailed ? 'Identification Failed' : 'We see...'}
        </CardTitle>
        <CardDescription className={isFailed ? 'text-destructive/80' : ''} dangerouslySetInnerHTML={{
          __html: isFailed 
            ? (result.message || "We couldn't identify the food in the image. Please try another one.")
            : `Based on your image, it looks like you have a plate of <strong class="text-primary">${result.foodName}</strong>.`
          }}>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isFailed && (
          <div>
            <h4 className="font-semibold mb-2">Key Ingredients Identified:</h4>
            <div className="flex flex-wrap gap-2">
              {parseIngredients(result.ingredients || "").map((ingredient, index) => (
                <span key={index} className="px-3 py-1 text-sm bg-muted text-muted-foreground rounded-full">
                  {ingredient}
                </span>
              ))}
            </div>
          </div>
        )}

        <form action={formAction}>
            <input type="hidden" name="foodName" value={result.foodName || ''} />
            <input type="hidden" name="ingredients" value={result.ingredients || ''} />
            {imagePreview && (
                <input type="hidden" name="image" value={imagePreview} />
            )}
            <GenerateRecipeButton />
        </form>
      </CardContent>
    </Card>
  );
}
