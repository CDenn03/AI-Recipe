
"use client";

import * as React from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ImageUploader } from '@/components/image-uploader';
import { IdentificationResultCard } from '@/components/identification-result-card';
import type { IdentifyFormState } from '@/app/actions';

export default function Home() {
  const [identificationState, setIdentificationState] = React.useState<IdentifyFormState | null>(null);

  const handleReset = () => {
    setIdentificationState(null);
  };

  return (
    <div className="flex flex-col min-h-dvh bg-background">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 md:py-16 flex flex-col items-center text-center">
        <h1 className="text-4xl md:text-6xl font-headline font-bold mb-4 text-foreground animate-fade-in-up">
          Let's get you cooking!
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-8 animate-fade-in-up animation-delay-200">
          Got some ingredients? Don't know what to cook? Let our AI chef whip up a delicious recipe for you.
        </p>
        <div className="w-full max-w-2xl">
          <ImageUploader onIdentificationComplete={setIdentificationState} onReset={handleReset} />
          {identificationState?.success && identificationState.result && (
            <div className="mt-8">
              <IdentificationResultCard result={identificationState.result} imagePreview={identificationState.image} />
            </div>
          )}
          {identificationState && !identificationState.success && (
             <div className="mt-8">
                <p className="text-destructive">{identificationState.message}</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
