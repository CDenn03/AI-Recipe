
"use client";

import * as React from "react";
import Image from "next/image";
import {
  Flame,
  Beef,
  Droplets,
  Wheat,
  Share2,
  Download,
  Check,
} from "lucide-react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import type { Recipe } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PartyPopper } from 'lucide-react';

type RecipeDisplayProps = {
  recipe: Omit<Recipe, "createdAt">;
};

export function RecipeDisplay({ recipe }: RecipeDisplayProps) {
  const recipeRef = React.useRef<HTMLDivElement>(null);
  const [isCopied, copy] = useCopyToClipboard();
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = React.useState(false);
  const [shareUrl, setShareUrl] = React.useState('');

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.href);
    }
  }, []);

  const handleShare = () => {
    copy(shareUrl);
    toast({
      title: "Link Copied!",
      description: "The recipe link has been copied to your clipboard.",
    });
  };

  const handleDownload = () => {
    if (recipeRef.current) {
      setIsDownloading(true);
      html2canvas(recipeRef.current, {
        scale: 2,
        backgroundColor: '#FFF9F3' // soft ivory
      }).then((canvas) => {
        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4",
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const ratio = canvasWidth / canvasHeight;
        let width = pdfWidth - 20; // with margin
        let height = width / ratio;
        
        if (height > pdfHeight - 20) {
            // content is too tall, let's scale it down to fit the page
            height = pdfHeight - 20;
            width = height * ratio;
        }
        
        const x = (pdfWidth - width) / 2; // center horizontally

        pdf.addImage(imgData, "PNG", x, 10, width, height);

        pdf.save(`${recipe.recipeName.replace(/ /g, "_")}.pdf`);
        setIsDownloading(false);
      }).catch(err => {
        console.error("Error generating PDF: ", err);
        toast({ variant: 'destructive', title: "Download Failed", description: "Could not generate PDF."})
        setIsDownloading(false);
      });
    }
  };

  const parseIngredients = (text: string) => {
    if (!text) return [];
    // Split by newline, semicolon, or comma for flexibility
    return text.split(/[\n;,]/).map(item => item.trim().replace(/^- /g, '')).filter(Boolean);
  }

  const parseInstructions = (text: string) => {
    if (!text) return [];
    // Check if the text already contains "Step X:"
    if (/Step \d+:|\n\d+\. /.test(text)) {
      // Split by "Step X:" or by newline followed by a number
      return text.split(/Step \d+:|\n\d+\. /).map(item => item.trim()).filter(Boolean);
    }
    // Otherwise, split by full stop followed by a space, assuming sentences are steps.
    return text.replace(/^Step \d+:\s*/, '').split(/(?<=\.)\s+/).map(item => item.trim()).filter(Boolean);
  }


  return (
    <div className="animate-fade-in-up">
    {recipe.isFallback && (
        <Alert className="mb-8 bg-accent/20 border-accent/50">
            <PartyPopper className="h-4 w-4 text-accent" />
            <AlertTitle className="font-headline text-accent">Not quite food, but here's a treat!</AlertTitle>
            <AlertDescription>
                We couldn't detect any ingredients in your image, so our chef whipped up a surprise dessert for you to try.
            </AlertDescription>
        </Alert>
    )}
    <Card ref={recipeRef} className="overflow-hidden shadow-xl bg-card">
      <CardHeader className="p-0 relative">
        {recipe.imageUrl && (
          <div className="relative w-full aspect-video">
            <Image
              src={recipe.imageUrl}
              alt={recipe.recipeName}
              fill
              className="object-cover"
            />
             <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
        )}
         <div className={`p-6 ${recipe.imageUrl ? 'absolute bottom-0 w-full' : ''}`}>
          <CardTitle className={`text-3xl md:text-4xl font-headline ${recipe.imageUrl ? 'text-white' : 'text-foreground'}`}>
            {recipe.recipeName}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-6 grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div>
            <h3 className="text-2xl font-headline font-bold mb-3 text-primary">Ingredients</h3>
            <ul className="list-disc list-inside space-y-1 text-foreground/90">
                {parseIngredients(recipe.ingredients).map((ingredient, i) => <li key={i}>{ingredient}</li>)}
            </ul>
          </div>
          <Separator />
          <div>
            <h3 className="text-2xl font-headline font-bold mb-3 text-primary">Instructions</h3>
            <div className="prose prose-sm max-w-none text-foreground/90 space-y-4">
                {parseInstructions(recipe.instructions).map((step, i) => <p key={i}><strong className="font-bold">Step {i+1}:</strong> {step}</p>)}
            </div>
          </div>
        </div>
        <aside className="space-y-6 md:border-l md:pl-8">
          <div>
            <h3 className="text-2xl font-headline font-bold mb-3">Nutritional Info</h3>
            <p className="text-xs text-muted-foreground mb-4">Estimated values per serving.</p>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Flame className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Calories:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.calories} kcal</span>
              </div>
              <div className="flex items-center gap-3">
                <Beef className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Protein:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.protein}g</span>
              </div>
              <div className="flex items-center gap-3">
                <Droplets className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Fat:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.fat}g</span>
              </div>
              <div className="flex items-center gap-3">
                <Wheat className="w-5 h-5 text-secondary" />
                <span className="font-semibold">Carbs:</span>
                <span className="ml-auto">{recipe.nutritionalInfo.carbs}g</span>
              </div>
            </div>
          </div>
          <Separator />
          <div>
            <h3 className="text-2xl font-headline font-bold mb-3">Actions</h3>
             <div className="flex flex-col sm:flex-row md:flex-col gap-2">
                <Button onClick={handleShare} variant="outline" className="w-full">
                  {isCopied ? <Check className="mr-2 h-4 w-4" /> : <Share2 className="mr-2 h-4 w-4" />}
                  {isCopied ? "Copied!" : "Share Recipe"}
                </Button>
                <Button onClick={handleDownload} disabled={isDownloading} className="w-full">
                  <Download className="mr-2 h-4 w-4" />
                  {isDownloading ? "Downloading..." : "Download PDF"}
                </Button>
              </div>
          </div>
        </aside>
      </CardContent>
    </Card>
    </div>
  );
}
