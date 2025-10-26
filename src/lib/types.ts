
import type { FieldValue } from "firebase/firestore";

export type NutritionalInfo = {
  servingSizeGrams: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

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
