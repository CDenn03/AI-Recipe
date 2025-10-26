
"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import { UploadCloud, X, Soup, Camera } from "lucide-react";
import { identifyFoodAction } from "@/app/actions";
import type { IdentifyFormState } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { CameraCapture } from "./camera-capture";

export function LoadingSpinner() {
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

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      disabled={disabled || pending}
      className="w-full sm:w-auto"
    >
      {pending ? <LoadingSpinner /> : <Soup />}
      {pending ? "Generating..." : "Generate Recipe"}
    </Button>
  );
}

type ImageUploaderProps = {
  onComplete: (state: IdentifyFormState) => void;
  onReset: () => void;
};

export function ImageUploader({ onComplete, onReset }: ImageUploaderProps) {
  const { toast } = useToast();
  const [preview, setPreview] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const formRef = React.useRef<HTMLFormElement>(null);
  const [isCameraDialogOpen, setIsCameraDialogOpen] = React.useState(false);

  const initialState: IdentifyFormState = { success: false, message: "" };
  const [state, formAction] = useActionState(identifyFoodAction, initialState);
  
  // Track if a submission has been made to avoid showing initial state toasts
  const hasSubmitted = React.useRef(false);

  React.useEffect(() => {
    if (!formRef.current || !hasSubmitted.current) return;
  
    if (state.logs) {
      console.log("--- Server Action Logs ---");
      state.logs.forEach(log => console.log(log));
      console.log("--------------------------");
    }
  
    if (state.success && state.recipe) {
      toast({
        title: "Recipe Generated!",
        description: state.message || `We've created a recipe for ${state.recipe.recipeName}.`,
      });
      onComplete({ ...state, imageUrl: preview || state.imageUrl });
    } else if (!state.success && state.message) {
      onComplete(state); // Pass state to parent to show error message
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: state.message || "An unexpected error occurred.",
      });
    }
  }, [state, onComplete, preview, toast]);

  const handleFormAction = (formData: FormData) => {
    hasSubmitted.current = true;
    console.log("Form submission triggered.");
    for (const [key, value] of formData.entries()) {
      console.log(`FormData entry: ${key}=${value instanceof File ? value.name : value}`);
    }
    formAction(formData);
  };

  const dataUrlToBlob = async (dataUrl: string) => {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    return new File([blob], "capture.webp", { type: "image/webp" });
  }

  const handleCapture = async (dataUrl: string) => {
    setPreview(dataUrl);
    onReset();
    
    if (fileInputRef.current) {
        const file = await dataUrlToBlob(dataUrl);
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        fileInputRef.current.files = dataTransfer.files;
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onReset(); 
    const file = event.target.files?.[0];
    if (file) {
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

  const handleAreaClick = () => {
    if (fileInputRef.current && !preview) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragging) setIsDragging(true);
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
    onReset(); 

    const file = event.dataTransfer.files?.[0];
    if (file && fileInputRef.current) {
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

      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      fileInputRef.current.files = dataTransfer.files;

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setPreview(null);
    onReset();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    hasSubmitted.current = false;
  };

  const placeholderImage = PlaceHolderImages[0];
  const isImageSelected = !!preview;

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg animate-fade-in-up animation-delay-400">
      <CardContent className="p-6">
        <form ref={formRef} action={handleFormAction}>
          <div className="space-y-4">
            <div
              className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors aspect-video flex flex-col justify-center items-center ${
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
                className="hidden"
                accept="image/png, image/jpeg, image/webp"
                onChange={handleImageChange}
              />
              {preview ? (
                <>
                  <Image src={preview} alt="Image preview" fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-contain rounded-lg" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 z-20 h-8 w-8 rounded-full"
                    onClick={(e) => {
                      e.stopPropagation();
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
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      priority
                      className="object-cover opacity-20 rounded-lg"
                    />
                  )}
                  <div className="z-10 bg-background/70 p-4 rounded-lg text-center pointer-events-auto">
                    <div className="flex justify-center items-center gap-4">
                       <div className="text-center">
                        <UploadCloud className="w-12 h-12 mb-2 mx-auto" />
                        <p className="font-semibold text-foreground">Click or drag file to upload</p>
                        <p className="text-xs">Supports: PNG, JPG, WEBP up to 5MB</p>
                       </div>
                       <div className="text-sm font-semibold text-muted-foreground">OR</div>
                       <div onClick={(e) => e.stopPropagation()}>
                        <Dialog open={isCameraDialogOpen} onOpenChange={setIsCameraDialogOpen}>
                          <DialogTrigger asChild>
                            <Button type="button" variant="outline" className="h-auto flex-col p-4">
                              <Camera className="w-12 h-12 mb-2" />
                              <span className="font-semibold text-foreground">Take Photo</span>
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-md">
                            <DialogHeader>
                              <DialogTitle>Take a Photo</DialogTitle>
                            </DialogHeader>
                            <CameraCapture onCapture={handleCapture} onClose={() => setIsCameraDialogOpen(false)} />
                          </DialogContent>
                        </Dialog>
                       </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 flex-wrap">
               <SubmitButton disabled={!isImageSelected} />
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
