// src/lib/types.ts
export interface NutritionalInfo {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  servingSizeGrams: number;
}

export interface Recipe {
  id: string;
  recipeName: string;
  ingredients: string[];
  instructions: string[];
  isFallback: boolean;
  nutritionalInfo: NutritionalInfo;
  imageUrl?: string;
  createdAt: string;
}

export type IdentifyFoodFromImageOutput = {
  isFood: boolean;
  foodName: string;
  ingredients: string;
};

export interface IdentifyFormState {
  success: boolean;
  message: string;
  result?: IdentifyFoodFromImageOutput & { message?: string };
  imageUrl?: string;
  recipe?: Omit<Recipe, "id" | "createdAt">;
  logs?: string[];
}

export interface RecipeProps {
  recipe: Recipe;
}
