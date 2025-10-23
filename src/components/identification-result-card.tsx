
"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import Image from 'next/image';
import { generateRecipeAction, type FormState, type IdentifyFoodFromImageOutput } from "@/app/actions";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "./image-uploader";
import { Badge } from "@/components/ui/badge";

type IdentificationResultCardProps = {
  identificationResult: IdentifyFoodFromImageOutput;
  image: string;
  onRecipeGenerated: (state: FormState) => void;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending && <LoadingSpinner />}
      {pending ? "Generating..." : "Generate Recipe"}
    </Button>
  );
}

export function IdentificationResultCard({
  identificationResult,
  image,
  onRecipeGenerated,
}: IdentificationResultCardProps) {
  const { toast } = useToast();
  const router = useRouter();

  const initialState: FormState = { success: false, message: "" };
  const [state, formAction] = useActionState(generateRecipeAction, initialState);

  React.useEffect(() => {
    if (state.success && state.recipeId) {
      toast({
        title: "Recipe Generated!",
        description: "Your delicious recipe is ready.",
      });
      // Pass the complete state up to the parent to handle UI changes
      onRecipeGenerated(state);
    } else if (!state.success && state.message) {
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: state.message,
      });
    }
  }, [state, onRecipeGenerated, toast, router]);

  // Automatically submit the form on component mount
  const formRef = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    formRef.current?.requestSubmit();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  return (
    <div className="mt-8 animate-fade-in-up">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>We see {identificationResult.foodName}!</CardTitle>
          <CardDescription>
            Here are the ingredients we identified. Click below to generate a recipe.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            {image && (
                <div className="relative w-full aspect-video rounded-lg overflow-hidden">
                    <Image src={image} alt="Identified food" fill className="object-cover" />
                </div>
            )}
            <div className="flex flex-wrap gap-2">
                {identificationResult.ingredients.split(',').map((ingredient: string) => (
                    <Badge key={ingredient.trim()} variant="secondary">{ingredient.trim()}</Badge>
                ))}
            </div>
            
            <form ref={formRef} action={formAction} className="hidden">
              <input type="hidden" name="foodName" value={identificationResult.foodName} />
              <input type="hidden" name="ingredients" value={identificationResult.ingredients} />
              <input type="hidden" name="photoDataUri" value={image} />
            </form>

        </CardContent>
        {/* The button is no longer needed as the form submits automatically */}
        {/* <CardFooter>
          <SubmitButton />
        </CardFooter> */}
      </Card>
    </div>
  );
}
