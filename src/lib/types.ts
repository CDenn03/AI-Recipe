import type { FieldValue } from "firebase/firestore";

export type NutritionalInfo = {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

export interface Recipe {
  id: string;
  recipeName: string;
  ingredients: string;
  instructions: string;
  isFallback: boolean;
  nutritionalInfo: {
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
  };
  imageUrl?: string;
  createdAt: string;
}
