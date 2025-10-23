"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import { generateRecipeAction } from "@/app/actions";
import type { identifyFoodAction } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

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

function dataUriToFile(dataUri: string): File {
  const byteString = atob(dataUri.split(",")[1]);
  const mimeString = dataUri.split(",")[0].split(":")[1].split(";")[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  const blob = new Blob([ab], { type: mimeString });
  return new File([blob], "uploaded_image", { type: mimeString });
}

export function IdentificationResultCard({ result, imagePreview }: IdentificationResultCardProps) {
  const [recipeState, setRecipeState] = useState<{
    loading: boolean;
    error?: string;
    data?: any;
  }>({ loading: false });

  useEffect(() => {
    if (result.success && result.foodName) {
      setRecipeState({ loading: true });
      const formData = new FormData();
      formData.append("foodName", result.foodName);
      if (imagePreview) {
        const file = dataUriToFile(imagePreview);
        formData.append("image", file);
      }
      generateRecipeAction({} as any, formData)
        .then((res) => {
          if (res.success) {
            setRecipeState({ loading: false, data: res.recipe });
          } else {
            setRecipeState({ loading: false, error: res.message });
          }
        })
        .catch((error) => {
          setRecipeState({ loading: false, error: error.message });
        });
    }
  }, [result, imagePreview]);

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

        <div>
          <h4 className="font-semibold mb-2">Generated Recipe:</h4>
          {recipeState.loading && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <LoadingSpinner />
              Generating recipe...
            </div>
          )}
          {recipeState.error && (
            <p className="text-destructive">{recipeState.error}</p>
          )}
          {recipeState.data && (
            <div className="space-y-4">
              <h5 className="font-medium text-lg">{recipeState.data.recipeName}</h5>
              <div>
                <h6 className="font-semibold mb-1">Ingredients:</h6>
                <ul className="list-disc pl-5 space-y-1">
                  {recipeState.data.ingredients.map((ingredient: string, index: number) => (
                    <li key={index}>{ingredient}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h6 className="font-semibold mb-1">Instructions:</h6>
                <p className="whitespace-pre-wrap">{recipeState.data.instructions}</p>
              </div>
              <div>
                <h6 className="font-semibold mb-1">Nutritional Info (per serving):</h6>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Calories: {recipeState.data.nutritionalInfo.calories}</li>
                  <li>Protein: {recipeState.data.nutritionalInfo.protein}g</li>
                  <li>Fat: {recipeState.data.nutritionalInfo.fat}g</li>
                  <li>Carbs: {recipeState.data.nutritionalInfo.carbs}g</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}