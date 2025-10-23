import { config } from 'dotenv';
config();

import '@/ai/flows/generate-fallback-recipe.ts';
import '@/ai/flows/generate-recipe-for-food.ts';
import '@/ai/flows/identify-food-from-image.ts';
