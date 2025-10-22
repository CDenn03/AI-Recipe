"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { UploadCloud, X } from "lucide-react";
import { generateRecipeAction, type FormState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const initialState: FormState = {
  success: false,
  message: "",
};

function LoadingSpinner() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="animate-spin"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} size="lg" className="w-full md:w-auto">
      {pending ? <LoadingSpinner /> : "Generate Recipe"}
    </Button>
  );
}

export function ImageUploader() {
  const [state, formAction] = useActionState(generateRecipeAction, initialState);
  const router = useRouter();
  const { toast } = useToast();
  const [preview, setPreview] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Handle click-based file selection
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File Too Large",
          description: "Please upload an image smaller than 5MB.",
        });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Reset file input before triggering click
  const handleAreaClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (fileInputRef.current && !preview) {
       // Prevent the click from propagating to the input itself if it's somehow bubbled
      if (event.target !== fileInputRef.current) {
        fileInputRef.current.value = ""; // Reset input value
        fileInputRef.current.click();
      }
    }
  };

  // Handle drag-and-drop
  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];
    if (file && fileInputRef.current) {
      // Validate file type and size
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: "Please upload a PNG, JPG, or WEBP image.",
        });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File Too Large",
          description: "Please upload an image smaller than 5MB.",
        });
        return;
      }

      // Assign file to input for form submission
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      fileInputRef.current.files = dataTransfer.files;

      // Generate preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  React.useEffect(() => {
    if (state.success && state.recipeId) {
      toast({ title: "Bon Appétit!", description: state.message });
      router.push(`/recipe/${state.recipeId}`);
    } else if (!state.success && state.message) {
      toast({
        variant: "destructive",
        title: "Oops!",
        description: state.message,
      });
    }
  }, [state, router, toast]);

  const placeholderImage = PlaceHolderImages.find((p) => p.id === "uploader-placeholder");

  return (
    <Card className="w-full max-w-2xl shadow-lg animate-fade-in-up animation-delay-400">
      <CardContent className="p-6">
        <form action={formAction}>
          <div className="space-y-4">
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors relative aspect-video flex flex-col justify-center items-center ${
                isDragging ? "border-primary bg-primary/10" : "border-muted hover:border-primary"
              } ${preview ? '' : 'cursor-pointer'}`}
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleAreaClick}
              role="button"
              aria-label="Upload image"
            >
              <input
                ref={fileInputRef}
                type="file"
                name="image"
                id="image"
                className="hidden" // Keep it hidden, not visually affecting layout
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageChange}
              />
              {preview ? (
                <>
                  <Image src={preview} alt="Image preview" fill className="object-contain rounded-lg" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 z-20 h-8 w-8 rounded-full"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent triggering handleAreaClick
                      handleRemoveImage();
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground z-0 pointer-events-none">
                  {placeholderImage && (
                    <Image
                      src={placeholderImage.imageUrl}
                      alt={placeholderImage.description}
                      data-ai-hint={placeholderImage.imageHint}
                      fill
                      className="object-cover opacity-20 rounded-lg"
                    />
                  )}
                  <div className="z-10 bg-background/70 p-4 rounded-lg">
                    <UploadCloud className="w-12 h-12 mb-2" />
                    <p className="font-semibold text-foreground">Click or drag file to this area to upload</p>
                    <p className="text-xs">Supports: PNG, JPG, WEBP up to 5MB</p>
                  </div>
                </div>
              )}
            </div>

            {state.message && !state.success && (
              <p className="text-sm font-medium text-destructive">{state.message}</p>
            )}

            <div className="flex justify-center">
              <SubmitButton />
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
