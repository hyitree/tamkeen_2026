import React, { useRef, useEffect, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Camera, User } from 'lucide-react';
import { useToast } from './ui/use-toast';

interface FaceRecognitionProps {
  mode: 'register' | 'login';
  onFaceData?: (faceData: string) => void;
  onFaceMatch?: (isMatch: boolean) => void;
  storedFaceData?: string;
}

const FaceRecognition: React.FC<FaceRecognitionProps> = ({
  mode,
  onFaceData,
  onFaceMatch,
  storedFaceData
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadModels();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const loadModels = async () => {
    try {
      setIsLoading(true);
      const MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';
      
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
      ]);
      
      setModelsLoaded(true);
      toast({
        title: "تم تحميل نماذج التعرف على الوجه",
        description: "يمكنك الآن استخدام التعرف على الوجه",
      });
    } catch (error) {
      console.error('Error loading face-api models:', error);
      toast({
        title: "خطأ في تحميل النماذج",
        description: "فشل في تحميل نماذج التعرف على الوجه",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setStream(mediaStream);
        setIsActive(true);
        
        toast({
          title: "تم تشغيل الكاميرا",
          description: mode === 'register' 
            ? "انظر إلى الكاميرا لتسجيل وجهك" 
            : "انظر إلى الكاميرا لتسجيل الدخول",
        });
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      toast({
        title: "خطأ في الوصول للكاميرا",
        description: "تأكد من السماح بالوصول للكاميرا",
        variant: "destructive",
      });
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      setIsActive(false);
    }
  };

  const detectFace = async () => {
    if (!videoRef.current || !modelsLoaded) return;

    try {
      const detections = await faceapi
        .detectAllFaces(videoRef.current, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptors();

      if (detections.length === 0) {
        toast({
          title: "لم يتم العثور على وجه",
          description: "تأكد من أن وجهك ظاهر بوضوح في الكاميرا",
          variant: "destructive",
        });
        return;
      }

      if (detections.length > 1) {
        toast({
          title: "عدة وجوه مكتشفة",
          description: "تأكد من أن وجهك فقط ظاهر في الكاميرا",
          variant: "destructive",
        });
        return;
      }

      const faceDescriptor = detections[0].descriptor;
      
      if (mode === 'register') {
        // Store face data for registration
        const faceData = JSON.stringify(Array.from(faceDescriptor));
        onFaceData?.(faceData);
        toast({
          title: "تم تسجيل الوجه بنجاح",
          description: "يمكنك الآن استخدام التعرف على الوجه لتسجيل الدخول",
        });
        stopCamera();
      } else if (mode === 'login' && storedFaceData) {
        // Compare with stored face data
        try {
          const storedDescriptor = new Float32Array(JSON.parse(storedFaceData));
          const distance = faceapi.euclideanDistance(faceDescriptor, storedDescriptor);
          const threshold = 0.6; // Adjust this threshold as needed
          
          const isMatch = distance < threshold;
          onFaceMatch?.(isMatch);
          
          if (isMatch) {
            toast({
              title: "تم التعرف على الوجه بنجاح",
              description: "مرحباً بك! جاري تسجيل الدخول...",
            });
          } else {
            toast({
              title: "فشل في التعرف على الوجه",
              description: "الوجه غير مطابق. حاول مرة أخرى",
              variant: "destructive",
            });
          }
          stopCamera();
        } catch (error) {
          console.error('Error comparing faces:', error);
          toast({
            title: "خطأ في مقارنة الوجوه",
            description: "حدث خطأ أثناء التحقق من الوجه",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Error detecting face:', error);
      toast({
        title: "خطأ في اكتشاف الوجه",
        description: "حدث خطأ أثناء اكتشاف الوجه",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-center flex items-center justify-center gap-2">
          <User className="h-5 w-5" />
          {mode === 'register' ? 'تسجيل الوجه' : 'التعرف على الوجه'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!modelsLoaded ? (
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">جاري تحميل نماذج التعرف على الوجه...</p>
          </div>
        ) : (
          <>
            <div className="relative">
              <video
                ref={videoRef}
                autoPlay
                muted
                className="w-full rounded-lg border"
                style={{ transform: 'scaleX(-1)' }}
              />
              <canvas
                ref={canvasRef}
                className="absolute top-0 left-0 w-full h-full"
              />
            </div>
            
            <div className="flex gap-2">
              {!isActive ? (
                <Button 
                  onClick={startCamera} 
                  className="flex-1"
                  disabled={isLoading}
                >
                  <Camera className="h-4 w-4 mr-2" />
                  تشغيل الكاميرا
                </Button>
              ) : (
                <>
                  <Button 
                    onClick={detectFace} 
                    className="flex-1"
                  >
                    {mode === 'register' ? 'تسجيل الوجه' : 'تسجيل الدخول'}
                  </Button>
                  <Button 
                    onClick={stopCamera} 
                    variant="outline"
                  >
                    إيقاف
                  </Button>
                </>
              )}
            </div>
            
            <p className="text-xs text-muted-foreground text-center">
              {mode === 'register' 
                ? 'انظر مباشرة إلى الكاميرا واضغط تسجيل الوجه'
                : 'انظر إلى الكاميرا لتسجيل الدخول بالتعرف على الوجه'
              }
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default FaceRecognition;