
"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { UploadCloud, X, TestTubeDiagonal, Soup } from "lucide-react";
import { generateRecipeAction, testConnectionAction, identifyFoodAction, type FormState } from "@/app/actions";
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
      viewBox="0 0 24"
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
  React.useEffect(() => {
    console.log(`ImageUploader: Submit button pending state: ${pending}`);
  }, [pending]);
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
  const formRef = React.useRef<HTMLFormElement>(null);
  const [isTesting, setIsTesting] = React.useState(false);
  const [isIdentifying, setIsIdentifying] = React.useState(false);


  const handleTestConnection = async () => {
    setIsTesting(true);
    toast({
      title: 'Testing Connection...',
      description: 'Sending a request to the Gemini API.',
    });
    console.log("ImageUploader: Testing connection...");
    const result = await testConnectionAction();
    console.log("ImageUploader: Test connection result:", result);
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
  
  const handleIdentifyFood = async () => {
    if (!formRef.current) return;
    setIsIdentifying(true);
    toast({ title: 'Identifying Food...', description: 'Please wait while we analyze the image.' });
    console.log("ImageUploader: Identifying food...");
    
    const formData = new FormData(formRef.current);
    const result = await identifyFoodAction(formData);

    console.log("ImageUploader: Identify food result:", result);
    if (result.success) {
      const description = result.foodName 
        ? `We see: ${result.foodName}. Ingredients: ${result.ingredients}`
        : result.message;
      toast({
        title: 'Identification Complete',
        description: description,
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Identification Failed',
        description: result.message,
      });
    }
    setIsIdentifying(false);
  };


  // Handle click-based file selection
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log("ImageUploader: handleImageChange triggered.");
    const file = event.target.files?.[0];
    if (file) {
      console.log(`ImageUploader: File selected via click: ${file.name}, size: ${file.size}, type: ${file.type}`);
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File Too Large",
          description: "Please upload an image smaller than 5MB.",
        });
        console.error("ImageUploader: File size validation failed.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
        console.log("ImageUploader: File preview generated.");
      };
      reader.readAsDataURL(file);
    } else {
      console.log("ImageUploader: No file selected.");
    }
  };

  // Reset file input before triggering click
  const handleAreaClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (fileInputRef.current && !preview) {
      console.log("ImageUploader: Upload area clicked.");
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
    if (!isDragging) setIsDragging(true);
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
    console.log("ImageUploader: Drag entered.");
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    console.log("ImageUploader: Drag left.");
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    console.log("ImageUploader: File dropped.");

    const file = event.dataTransfer.files?.[0];
    if (file && fileInputRef.current) {
      console.log(`ImageUploader: File dropped: ${file.name}, size: ${file.size}, type: ${file.type}`);
      // Validate file type and size
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: "Please upload a PNG, JPG, or WEBP image.",
        });
        console.error("ImageUploader: Invalid file type.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "File Too Large",
          description: "Please upload an image smaller than 5MB.",
        });
        console.error("ImageUploader: File too large.");
        return;
      }

      // Assign file to input for form submission
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      fileInputRef.current.files = dataTransfer.files;
      console.log("ImageUploader: File assigned to input for form submission.");

      // Generate preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
        console.log("ImageUploader: Dropped file preview generated.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    console.log("ImageUploader: Removing image.");
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  React.useEffect(() => {
    console.log("ImageUploader: Server action state updated:", state);
    if (state.success && state.recipeId) {
      toast({ title: "Bon Appétit!", description: state.message });
      console.log(`ImageUploader: Success! Redirecting to /recipe/${state.recipeId}`);
      router.push(`/recipe/${state.recipeId}`);
    } else if (!state.success && state.message) {
      toast({
        variant: "destructive",
        title: "Oops!",
        description: state.message,
      });
      console.error(`ImageUploader: Server action failed with message: "${state.message}"`);
    }
  }, [state, router, toast]);

  const placeholderImage = PlaceHolderImages.find((p) => p.id === "uploader-placeholder");
  const isImageSelected = !!preview;

  return (
    <Card className="w-full max-w-2xl shadow-lg animate-fade-in-up animation-delay-400">
      <CardContent className="p-6">
        <form ref={formRef} action={formAction}>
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

            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 flex-wrap">
              <SubmitButton />
               <Button
                type="button"
                variant="secondary"
                onClick={handleIdentifyFood}
                disabled={!isImageSelected || isIdentifying}
              >
                {isIdentifying ? <LoadingSpinner /> : <Soup className="mr-2 h-4 w-4" />}
                Identify Food
              </Button>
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
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
