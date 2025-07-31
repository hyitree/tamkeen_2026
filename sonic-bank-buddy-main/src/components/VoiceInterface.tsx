import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Mic, MicOff, Volume2 } from 'lucide-react';

interface VoiceInterfaceProps {
  onCommand: (command: string) => void;
  isListening: boolean;
  isActive: boolean;
  userBalance?: number;
}

const VoiceInterface: React.FC<VoiceInterfaceProps> = ({ 
  onCommand, 
  isListening, 
  isActive,
  userBalance 
}) => {
  const { toast } = useToast();
  const [hasPermission, setHasPermission] = useState(false);

  const checkMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setHasPermission(true);
      return true;
    } catch (error) {
      console.error('Microphone permission denied:', error);
      toast({
        title: "مطلوب الوصول للميكروفون",
        description: "من فضلك اسمح بالوصول للميكروفون لكي تعمل الأوامر الصوتية.",
        variant: "destructive",
      });
      return false;
    }
  };

  useEffect(() => {
    checkMicrophonePermission();
  }, []);

  const handleStartListening = async () => {
    if (!hasPermission) {
      const granted = await checkMicrophonePermission();
      if (!granted) return;
    }
    onCommand('start_listening');
  };

  const handleStopListening = () => {
    onCommand('stop_listening');
  };

  const getButtonVariant = () => {
    if (isListening) return 'voice-listening';
    if (isActive) return 'voice-active';
    return 'voice';
  };

  const getButtonIcon = () => {
    if (isListening) return <Mic className="h-8 w-8" />;
    if (isActive) return <Volume2 className="h-8 w-8" />;
    return <MicOff className="h-8 w-8" />;
  };

  const getButtonText = () => {
    if (isListening) return 'أستمع...';
    if (isActive) return 'الصوت نشط';
    return 'تفعيل الصوت';
  };

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 z-50">
      <div className="bg-card/90 backdrop-blur-sm border border-border rounded-2xl p-6 shadow-elevated">
        <div className="flex flex-col items-center gap-4">
          <Button
            onClick={isListening ? handleStopListening : handleStartListening}
            variant={getButtonVariant()}
            size="lg"
            className="h-20 w-20 rounded-full"
          >
            {getButtonIcon()}
          </Button>
          
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">{getButtonText()}</p>
            {isListening && (
              <p className="text-sm text-muted-foreground mt-1">
                قل: "اعرض الرصيد"، "تحويل أموال"، أو "اعرض المعاملات"
              </p>
            )}
            {!isListening && !isActive && (
              <p className="text-xs text-muted-foreground mt-1">
                اضغط لتفعيل المساعد الصوتي
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceInterface;