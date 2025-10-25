
"use client";

import * as React from "react";
import Image from "next/image";
import {
  Flame,
  Beef,
  Droplets,
  Wheat,
} from "lucide-react";
import type { Recipe } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PartyPopper } from 'lucide-react';

type RecipeResultDisplayProps = {
  recipe: Omit<Recipe, "createdAt" | "id">;
};

export function RecipeResultDisplay({ recipe }: RecipeResultDisplayProps) {
  const recipeRef = React.useRef<HTMLDivElement>(null);

  return (
    <div className="animate-fade-in-up">
    {recipe.isFallback && (
        <Alert className="mb-8 bg-accent/20 border-accent/50 text-left">
            <PartyPopper className="h-4 w-4 text-accent" />
            <AlertTitle className="font-headline text-accent">Not quite food, but here's a treat!</AlertTitle>
            <AlertDescription>
                We couldn't detect any ingredients in your image, so our chef whipped up a surprise dessert for you to try.
            </AlertDescription>
        </Alert>
    )}
    <Card ref={recipeRef} className="overflow-hidden shadow-xl bg-card text-left">
      <CardHeader className="relative p-0">
        {recipe.imageUrl && (
          <div className="relative w-full aspect-video">
            <Image
              src={recipe.imageUrl}
              alt={recipe.recipeName}
              fill
              className="object-cover"
            />
             <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
        )}
         <div className={`p-6 ${recipe.imageUrl ? 'absolute bottom-0 w-full' : ''}`}>
          <CardTitle className={`text-3xl md:text-4xl font-headline ${recipe.imageUrl ? 'text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.5)]' : 'text-foreground'}`}>
            {recipe.recipeName}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-6 grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div>
            <h3 className="text-2xl font-headline font-bold mb-3 text-primary">Ingredients</h3>
            <ul className="space-y-1 text-foreground/90">
              {recipe.ingredients.map((ingredient, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-bold">{`${i + 1}.`}</span>
                  <span>{ingredient}</span>
                </li>
              ))}
            </ul>
          </div>
          <Separator />
          <div>
            <h3 className="text-2xl font-headline font-bold mb-3 text-primary">Instructions</h3>
            <ol className="prose prose-sm max-w-none text-foreground/90 space-y-4">
              {recipe.instructions.map((step, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-bold">{`${i + 1}.`}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <aside className="space-y-6 md:border-l md:pl-8">
          <div>
            <h3 className="text-2xl font-headline font-bold mb-3">Nutritional Info</h3>
            <p className="text-xs text-muted-foreground mb-4">Per ~{recipe.nutritionalInfo.servingSizeGrams}g serving.</p>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Flame className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Calories:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.calories} kcal</span>
              </div>
              <div className="flex items-center gap-3">
                <Beef className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Protein:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.protein}g</span>
              </div>
              <div className="flex items-center gap-3">
                <Droplets className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Fat:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.fat}g</span>
              </div>
              <div className="flex items-center gap-3">
                <Wheat className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Carbs:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.carbs}g</span>
              </div>
            </div>
          </div>
        </aside>
      </CardContent>
    </Card>
    </div>
  );
}
