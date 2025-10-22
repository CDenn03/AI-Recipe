import type { FieldValue } from "firebase/firestore";

export type NutritionalInfo = {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

export type Recipe = {
  id: string;
  isFallback: boolean;
  recipeName: string;
  ingredients: string;
  instructions: string;
  imageUrl?: string;
  nutritionalInfo: NutritionalInfo;
  createdAt: FieldValue;
};
