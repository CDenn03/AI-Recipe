
"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useFormStatus } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { generateRecipeAction, type GenerateRecipeFormState } from "@/app/actions";
import type { IdentifyFoodFromImageOutput } from "@/ai/flows/identify-food-from-image";
import { Badge } from "@/components/ui/badge";
import { Soup, PartyPopper } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";

type IdentificationResultCardProps = {
  result: IdentifyFoodFromImageOutput;
  image?: string;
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
    <Button
      type="submit"
      disabled={pending}
      className="w-full sm:w-auto"
    >
      {pending ? <LoadingSpinner /> : <Soup className="mr-2 h-4 w-4" />}
      Generate Recipe
    </Button>
  );
}

export function IdentificationResultCard({ result, image }: IdentificationResultCardProps) {
  const router = useRouter();
  const { toast } = useToast();

  const initialState: GenerateRecipeFormState = { success: false, message: "" };
  const [state, formAction] = useActionState(generateRecipeAction, initialState);

  React.useEffect(() => {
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

  const ingredients = result.ingredients.split(',').map(i => i.trim()).filter(Boolean);

  return (
    <Card className="animate-fade-in-up">
      <CardHeader>
        {result.isFood ? (
          <>
            <CardTitle>We see {result.foodName}!</CardTitle>
            <CardDescription>
              Here are the main ingredients we identified. Ready to cook?
            </CardDescription>
          </>
        ) : (
          <CardTitle>Not quite food...</CardTitle>
        )}
      </CardHeader>
      <CardContent>
        {result.isFood ? (
          <div className="flex flex-wrap gap-2">
            {ingredients.map((ingredient) => (
              <Badge key={ingredient} variant="secondary">{ingredient}</Badge>
            ))}
          </div>
        ) : (
          <Alert>
              <PartyPopper className="h-4 w-4" />
              <AlertTitle>No food detected!</AlertTitle>
              <AlertDescription>
                We couldn't find any food in your image, but we can still whip up a surprise dessert recipe for you.
              </AlertDescription>
          </Alert>
        )}
      </CardContent>
      <CardFooter>
        <form action={formAction} className="w-full">
          <input type="hidden" name="foodName" value={result.isFood ? result.foodName : ''} />
          {image && <input type="hidden" name="photoDataUri" value={image} />}
          <SubmitButton />
          {!state.success && state.message && (
            <p className="mt-2 text-sm text-destructive">{state.message}</p>
          )}
        </form>
      </CardFooter>
    </Card>
  );
}
