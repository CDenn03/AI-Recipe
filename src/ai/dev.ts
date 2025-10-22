import { config } from 'dotenv';
config();

import '@/ai/flows/generate-fallback-recipe.ts';
import '@/ai/flows/generate-recipe-from-ingredients.ts';
import '@/ai/flows/detect-ingredients-from-image.ts';