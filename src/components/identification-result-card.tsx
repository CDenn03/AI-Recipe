
"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { generateRecipeAction } from "@/app/actions";
import type { FormState, identifyFoodAction } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertCircle, Soup } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFormStatus } from "react-dom";

type IdentificationResult = Awaited<ReturnType<typeof identifyFoodAction>>;

type IdentificationResultCardProps = {
  result: IdentificationResult;
  imagePreview?: string;
};

function LoadingSpinner() {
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

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? <LoadingSpinner /> : <Soup className="mr-2 h-4 w-4" />}
      {pending ? "Generating..." : "Generate Recipe"}
    </Button>
  );
}

export function IdentificationResultCard({ result, imagePreview }: IdentificationResultCardProps) {
  const router = useRouter();
  const initialState: FormState = { success: false, message: "" };
  const [state, formAction] = useActionState(generateRecipeAction, initialState);

  React.useEffect(() => {
    if (state.success && state.recipeId) {
      router.push(`/recipe/${state.recipeId}`);
    }
  }, [state, router]);

  if (!result.success || !result.foodName) {
    return (
      <Card className="w-full max-w-2xl mt-8 animate-fade-in-up border-destructive bg-destructive/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle />
            Identification Failed
          </CardTitle>
          <CardDescription className="text-destructive/80">
            {result.message || "We couldn't identify the food in the image. Please try another one."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const parseIngredients = (ingredients: string) => {
    if (!ingredients) return [];
    return ingredients.split(",").map((item) => item.trim()).filter(Boolean);
  };

  return (
    <Card className="w-full max-w-2xl mt-8 animate-fade-in-up">
      <CardHeader>
        <CardTitle>We see...</CardTitle>
        <CardDescription>
          Based on your image, it looks like you have a plate of <strong className="text-primary">{result.foodName}</strong>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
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

        <div className="border-t pt-6">
          <h4 className="font-semibold mb-2">Ready to cook?</h4>
          <p className="text-sm text-muted-foreground mb-4">
            Click the button below to generate a full recipe.
          </p>
          <form action={formAction} className="flex flex-col items-center gap-4">
            <input type="hidden" name="foodName" value={result.foodName} />
            {imagePreview && (
              <input type="hidden" name="photoDataUri" value={imagePreview} />
            )}
            <SubmitButton />
            {!state.success && state.message && (
              <p className="text-sm text-destructive">{state.message}</p>
            )}
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
