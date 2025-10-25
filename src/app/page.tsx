
"use client";

import * as React from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ImageUploader } from '@/components/image-uploader';
import { RecipeResultDisplay } from '@/components/recipe-result-display';
import type { IdentifyFormState } from '@/app/actions';
import type { Recipe } from '@/lib/types';

export default function Home() {
  const [resultState, setResultState] = React.useState<IdentifyFormState | null>(null);

  const handleReset = () => {
    setResultState(null);
  };

  const recipe = resultState?.success ? resultState.recipe : undefined;

  return (
    <div className="flex flex-col min-h-dvh bg-background">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-16 flex flex-col items-center text-center">
        <h1 className="text-4xl md:text-6xl font-headline font-bold mb-4 text-foreground animate-fade-in-up">
          Let's get you cooking!
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl animate-fade-in-up animation-delay-200">
          Got a delicious meal and you don't know how to cook it?
        </p>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-8 animate-fade-in-up animation-delay-200">
        Let our AI chef whip up a delicious recipe for you.
        </p>
        <div className="w-full max-w-4xl">
          {!recipe && (
             <ImageUploader onComplete={setResultState} onReset={handleReset} />
          )}
         
          {resultState && !resultState.success && (
             <div className="mt-8">
                <p className="text-destructive">{resultState.message}</p>
            </div>
          )}

          {recipe && (
            <div className="mt-8">
              <RecipeResultDisplay recipe={recipe as Omit<Recipe, 'createdAt' | 'id'>} />
              <button onClick={handleReset} className="mt-8 px-4 py-2 bg-primary text-primary-foreground rounded-md">Try another one</button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
