
"use client";

import * as React from "react";
import Image from "next/image";
import { UploadCloud, X, TestTubeDiagonal, Soup, UtensilsCrossed } from "lucide-react";
import { identifyFoodAction } from "@/app/actions";
import type { IdentifyFormState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

type ImageUploaderProps = {
  onIdentificationComplete: (state: IdentifyFormState) => void;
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

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={disabled || pending}>
      {pending ? <LoadingSpinner /> : <UtensilsCrossed className="mr-2 h-4 w-4" />}
      Identify Food
    </Button>
  );
}

export function ImageUploader({ onIdentificationComplete }: ImageUploaderProps) {
  const { toast } = useToast();
  const [preview, setPreview] = React.useState<string | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isTesting, setIsTesting] = React.useState(false);

  const initialState: IdentifyFormState = { success: false, message: "" };
  const [state, formAction] = useActionState(identifyFoodAction, initialState);

  React.useEffect(() => {
    if (state.success && state.result) {
      toast({
        title: "Identification Complete!",
        description: state.result.isFood ? `We see ${state.result.foodName}.` : "We couldn't identify any food.",
      });
      onIdentificationComplete(state);
    } else if (!state.success && state.message) {
      toast({
        variant: "destructive",
        title: "Identification Failed",
        description: state.message,
      });
    }
  }, [state, onIdentificationComplete, toast]);

  const handleTestConnection = async () => {
    setIsTesting(true);
    toast({
      title: 'Testing Connection...',
      description: 'Sending a request to the Gemini API.',
    });
    const result = await testConnectionAction();
    if (result.success) {
      toast({
        title: 'Connection Successful!',
        description: `API says: "${result.message}"`,
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Connection Failed',
        description: result.message,
      });
    }
    setIsTesting(false);
  };

  const handleFileChange = (file: File | null) => {
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File Too Large",
          description: "Please upload an image smaller than 5MB.",
        });
        return;
      }
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: "Please upload a PNG, JPG, or WEBP image.",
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

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] || null;
    handleFileChange(file);
  };

  const handleRemoveImage = () => {
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const placeholderImage = PlaceHolderImages.find((p) => p.id === "uploader-placeholder");
  const isImageSelected = !!preview;

  return (
    <Card className="w-full shadow-lg animate-fade-in-up animation-delay-400">
      <CardContent className="p-6">
        <form action={formAction} className="space-y-4">
          <div
            className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors aspect-video flex flex-col justify-center items-center ${
              isDragging ? "border-primary bg-primary/10" : "border-muted hover:border-primary"
            } ${preview ? '' : 'cursor-pointer'}`}
            onDragOver={handleDragOver}
            onDragEnter={(e) => {e.preventDefault(); setIsDragging(true);}}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleAreaClick}
            role="button"
            aria-label="Upload image"
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/png, image/jpeg, image/webp"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
            />
            {preview && <input type="hidden" name="photoDataUri" value={preview} />}

            {preview ? (
              <>
                <Image src={preview} alt="Image preview" fill sizes="50vw" className="object-contain rounded-lg" priority/>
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
                    sizes="50vw"
                    priority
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

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 flex-wrap">
             <SubmitButton disabled={!isImageSelected} />
            <Button
              type="button"
              variant="outline"
              onClick={handleTestConnection}
              disabled={isTesting}
            >
              {isTesting ? <LoadingSpinner /> : <TestTubeDiagonal className="mr-2 h-4 w-4" />}
              Test Connection
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
