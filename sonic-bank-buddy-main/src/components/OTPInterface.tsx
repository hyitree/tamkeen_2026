import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Shield, ArrowLeft, RefreshCw } from 'lucide-react';

interface OTPInterfaceProps {
  onVerify: (otp: string) => void;
  onBack: () => void;
  isLoading?: boolean;
  transferDetails: {
    recipientName: string;
    amount: number;
    recipientAccount: string;
  };
}

const OTPInterface: React.FC<OTPInterfaceProps> = ({ 
  onVerify, 
  onBack, 
  isLoading = false, 
  transferDetails 
}) => {
  const [otp, setOtp] = useState(['', '', '', '']);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { toast } = useToast();

  // Timer countdown
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [timeLeft]);

  const handleInputChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digit
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all fields are filled
    if (newOtp.every(digit => digit !== '') && !isLoading) {
      handleVerify(newOtp.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = (otpCode?: string) => {
    const code = otpCode || otp.join('');
    if (code.length !== 4) {
      toast({
        title: "خطأ",
        description: "يرجى إدخال رمز التحقق كاملاً (4 أرقام)",
        variant: "destructive",
      });
      return;
    }
    onVerify(code);
  };

  const handleResendOTP = () => {
    setTimeLeft(300);
    setCanResend(false);
    setOtp(['', '', '', '']);
    inputRefs.current[0]?.focus();
    toast({
      title: "تم إرسال الرمز",
      description: "تم إرسال رمز تحقق جديد إلى هاتفك",
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-md mx-auto">
      <Card className="shadow-elevated">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onBack}
              className="p-1"
              disabled={isLoading}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="text-center flex-1">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Shield className="h-6 w-6 text-primary" />
                <CardTitle>تأكيد العملية</CardTitle>
              </div>
              <CardDescription>
                أدخل رمز التحقق المرسل إلى هاتفك
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Transfer Summary */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <h3 className="font-semibold text-sm text-muted-foreground">ملخص التحويل</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span>المستفيد:</span>
                <span className="font-medium">{transferDetails.recipientName}</span>
              </div>
              <div className="flex justify-between">
                <span>رقم الحساب:</span>
                <span className="font-medium font-mono">{transferDetails.recipientAccount}</span>
              </div>
              <div className="flex justify-between">
                <span>المبلغ:</span>
                <span className="font-bold text-primary">
                  {new Intl.NumberFormat('ar-SA', {
                    style: 'currency',
                    currency: 'SAR',
                    minimumFractionDigits: 2,
                  }).format(transferDetails.amount)}
                </span>
              </div>
            </div>
          </div>

          {/* OTP Input */}
          <div className="space-y-4">
            <div className="flex justify-center gap-3">
              {otp.map((digit, index) => (
                <Input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleInputChange(index, e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-12 h-12 text-center text-lg font-bold"
                  disabled={isLoading}
                  autoFocus={index === 0}
                />
              ))}
            </div>

            {/* Timer */}
            <div className="text-center">
              {timeLeft > 0 ? (
                <p className="text-sm text-muted-foreground">
                  انتهاء صلاحية الرمز خلال: <span className="font-mono font-bold">{formatTime(timeLeft)}</span>
                </p>
              ) : (
                <p className="text-sm text-destructive">
                  انتهت صلاحية الرمز
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                onClick={() => handleVerify()}
                disabled={isLoading || otp.some(digit => digit === '') || timeLeft === 0}
                className="w-full"
                variant="banking"
              >
                {isLoading ? 'جاري التحقق...' : 'تأكيد العملية'}
              </Button>

              <Button
                onClick={handleResendOTP}
                disabled={!canResend || isLoading}
                variant="outline"
                className="w-full"
              >
                <RefreshCw className="h-4 w-4 ml-2" />
                إرسال رمز جديد
              </Button>
            </div>
          </div>

          {/* Help Text */}
          <div className="text-center text-xs text-muted-foreground">
            لم تستلم الرمز؟ تأكد من رقم هاتفك وتحقق من رسائل SMS
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OTPInterface;