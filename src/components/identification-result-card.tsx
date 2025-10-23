
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFormState, useFormStatus } from "react-dom";
import { generateRecipeAction } from "@/app/actions";
import type { identifyFoodAction } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, ChefHat } from "lucide-react";

type IdentificationResult = Awaited<ReturnType<typeof identifyFoodAction>>;

type IdentificationResultCardProps = {
  result: IdentificationResult;
};

function LoadingSpinner() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24"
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
      {pending ? <LoadingSpinner /> : <ChefHat className="mr-2 h-4 w-4" />}
      Generate Full Recipe
    </Button>
  );
}

export function IdentificationResultCard({ result }: IdentificationResultCardProps) {
  const router = useRouter();
  const { toast } = useToast();

  const initialState = { success: false, message: "" };
  const [state, dispatch] = useFormState(generateRecipeAction, initialState);

  React.useEffect(() => {
    if (state.success && state.recipeId) {
      toast({
        title: "Recipe Generated!",
        description: "Redirecting you to the recipe page...",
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
     return ingredients.split(',').map(item => item.trim()).filter(Boolean);
  }

  return (
    <Card className="w-full max-w-2xl mt-8 animate-fade-in-up">
      <CardHeader>
        <CardTitle>We see...</CardTitle>
        <CardDescription>
          Based on your image, it looks like you have a plate of <strong className="text-primary">{result.foodName}</strong>.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <h4 className="font-semibold mb-2">Key Ingredients Identified:</h4>
        <div className="flex flex-wrap gap-2">
            {parseIngredients(result.ingredients || '').map((ingredient, index) => (
                <span key={index} className="px-3 py-1 text-sm bg-muted text-muted-foreground rounded-full">
                    {ingredient}
                </span>
            ))}
        </div>
      </CardContent>
      <CardFooter className="bg-muted/50 p-4 flex justify-center sm:justify-end">
         <form action={dispatch}>
            {/* Hidden input to pass the identified food name to the server action */}
            <input type="hidden" name="foodName" value={result.foodName} />
            <input type="hidden" name="image" value={(document.querySelector('input[name="image"]') as HTMLInputElement)?.files?.[0] ? URL.createObjectURL((document.querySelector('input[name="image"]') as HTMLInputElement).files![0]) : ''} />
            <SubmitButton />
        </form>
      </CardFooter>
    </Card>
  );
}
