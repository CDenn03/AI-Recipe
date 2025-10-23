
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { generateRecipeAction, type IdentifyFormState, type FormState } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, Soup } from "lucide-react";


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
        <Button type="submit" disabled={pending} className="w-full">
            {pending ? <LoadingSpinner /> : <Soup />}
            {pending ? "Generating..." : "Generate Recipe"}
        </Button>
    )
}

function dataUriToURL(dataUri: string): string {
    const byteString = atob(dataUri.split(",")[1]);
    const mimeString = dataUri.split(",")[0].split(":")[1].split(";")[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeString });
    return URL.createObjectURL(blob);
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
        toast({
            title: "Recipe Generated!",
            description: "Redirecting you to your new recipe...",
        });
        router.push(`/recipe/${state.recipeId}`);
    } else if (!state.success && state.message) {
        toast({
            variant: "destructive",
            title: "Generation Failed",
            description: state.message,
        });
    }
  }, [state, router, toast]);

  if (!result.foodName) {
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

        <form action={formAction}>
            <input type="hidden" name="foodName" value={result.foodName} />
            {imagePreview && (
                <input type="hidden" name="image" value={imagePreview} />
            )}
            <SubmitButton />
        </form>

      </CardContent>
    </Card>
  );
}
