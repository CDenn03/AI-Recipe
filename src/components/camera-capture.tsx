
"use client";

import * as React from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Camera, RefreshCcw, AlertTriangle } from "lucide-react";

type CameraCaptureProps = {
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
};

export function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const { toast } = useToast();
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = React.useState<boolean | null>(null);
  const [stream, setStream] = React.useState<MediaStream | null>(null);

  const stopStream = React.useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  React.useEffect(() => {
    const getCameraPermission = async () => {
      // If we already have a stream, don't ask for another one
      if (stream) return;

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setHasCameraPermission(true);
        setStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use this feature.',
        });
      }
    };

    getCameraPermission();

    // Cleanup function runs when component unmounts
    return () => {
      stopStream();
    };
  }, [stream, stopStream, toast]);

  const handleCapture = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/webp");
        onCapture(dataUrl);
        stopStream(); // Stop the stream immediately after capture
        onClose();
      } else {
        toast({
            variant: "destructive",
            title: "Capture Failed",
            description: "Could not capture image from video stream.",
        });
      }
    }
  };

  const handleRetry = async () => {
     try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setHasCameraPermission(true);
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (error) {
        console.error('Error retrying camera access:', error);
        toast({
          variant: 'destructive',
          title: 'Camera Access Still Denied',
          description: 'Please check your browser settings.',
        });
      }
  }

  return (
    <div className="flex flex-col gap-4">
        <div className="relative w-full aspect-video bg-muted rounded-md overflow-hidden">
             <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
             {hasCameraPermission === false && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 p-4 text-center">
                    <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
                    <h3 className="text-lg font-bold text-destructive">Camera Access Required</h3>
                    <p className="text-sm text-muted-foreground mb-4">Please allow camera access to use this feature.</p>
                    <Button onClick={handleRetry}>
                        <RefreshCcw className="mr-2 h-4 w-4" />
                        Retry
                    </Button>
                </div>
             )}
        </div>
      <div className="flex justify-center">
        <Button onClick={handleCapture} disabled={!hasCameraPermission} size="lg" className="rounded-full w-16 h-16">
          <Camera className="w-8 h-8" />
          <span className="sr-only">Capture Photo</span>
        </Button>
      </div>
    </div>
  );
}
