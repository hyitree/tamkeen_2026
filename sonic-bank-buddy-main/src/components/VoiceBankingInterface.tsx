import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTTS } from '@/hooks/useTTS';
import { Mic, Volume2 } from 'lucide-react';

interface Transaction {
  beneficiary: string;
  amount: number;
  purpose: string;
  timestamp: Date;
}

type VoiceStep = 'balance' | 'beneficiary' | 'amount' | 'purpose' | 'confirmation' | 'completed';

const VoiceBankingInterface: React.FC = () => {
  // Mock balance
  const [balance] = useState(3200);
  const [currentStep, setCurrentStep] = useState<VoiceStep>('balance');
  const [isActive, setIsActive] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Current transaction data
  const [beneficiary, setBeneficiary] = useState('');
  const [amount, setAmount] = useState(0);
  const [purpose, setPurpose] = useState('');
  
  const { toast } = useToast();
  
  // Voice functionality
  const { result, isListening, startListening, stopListening, resetResult } = useSpeechRecognition({
    continuous: false,
    interimResults: true,
    lang: 'ar-SA'
  });
  const { speak, stop: stopTTS, isSpeaking } = useTTS();

  // Auto-start voice interface
  useEffect(() => {
    let mounted = true;
    
    const autoStart = async () => {
      if (mounted && !isActive) {
        console.log('Auto-starting voice banking interface');
        setIsActive(true);
        setTimeout(() => {
          if (mounted) {
            startBalanceStep();
          }
        }, 2000);
      }
    };

    autoStart();

    return () => {
      mounted = false;
    };
  }, []);

  const startBalanceStep = () => {
    const message = `مرحباً بك في النظام المصرفي الصوتي. رصيدك الحالي هو ${balance} ريال سعودي. من اسم المستفيد الذي تريد التحويل إليه؟`;
    console.log('Starting balance step:', message);
    speak(message);
    setCurrentStep('beneficiary');
    setTimeout(() => {
      startListening();
    }, 6000);
  };

  const processBeneficiaryStep = (transcript: string) => {
    const words = transcript.trim().split(' ').filter(word => word.length > 0);
    const excludeWords = ['تحويل', 'أريد', 'أريد', 'نعم', 'لا', 'شكرا', 'من', 'إلى', 'ريال'];
    const cleanWords = words.filter(word => !excludeWords.includes(word.toLowerCase()));
    
    if (cleanWords.length >= 1 && cleanWords.length <= 3) {
      const extractedName = cleanWords.join(' ');
      setBeneficiary(extractedName);
      const message = `تم تسجيل اسم ${extractedName}. كم المبلغ الذي تريد تحويله بالريال السعودي؟`;
      speak(message);
      setCurrentStep('amount');
      setTimeout(() => {
        startListening();
      }, 4000);
    } else {
      speak("يرجى قول اسم المستفيد بوضوح");
      setTimeout(() => {
        startListening();
      }, 3000);
    }
  };

  const processAmountStep = (transcript: string) => {
    const amountMatch = transcript.match(/(\d+\.?\d*)/);
    if (amountMatch) {
      const transferAmount = parseFloat(amountMatch[1]);
      
      if (transferAmount <= 0) {
        speak("يرجى قول مبلغ صحيح أكبر من الصفر");
        setTimeout(() => {
          startListening();
        }, 3000);
        return;
      }
      
      if (transferAmount > balance) {
        speak(`رصيدك غير كافي. رصيدك الحالي هو ${balance} ريال. يرجى قول مبلغ أقل`);
        setTimeout(() => {
          startListening();
        }, 4000);
        return;
      }
      
      setAmount(transferAmount);
      speak(`تم تسجيل المبلغ ${transferAmount} ريال. ما هو الغرض من هذا التحويل؟`);
      setCurrentStep('purpose');
      setTimeout(() => {
        startListening();
      }, 4000);
    } else {
      speak("لم أستطع فهم المبلغ. يرجى قول المبلغ بالأرقام");
      setTimeout(() => {
        startListening();
      }, 3000);
    }
  };

  const processPurposeStep = (transcript: string) => {
    if (transcript.trim().length >= 2) {
      setPurpose(transcript.trim());
      const message = `أنت تحول ${amount} ريال إلى ${beneficiary} لغرض ${transcript.trim()}. هل تريد تأكيد هذا التحويل؟ قل نعم للتأكيد أو لا للإلغاء`;
      speak(message);
      setCurrentStep('confirmation');
      setTimeout(() => {
        startListening();
      }, 8000);
    } else {
      speak("يرجى قول الغرض من التحويل");
      setTimeout(() => {
        startListening();
      }, 3000);
    }
  };

  const processConfirmationStep = (transcript: string) => {
    const command = transcript.toLowerCase();
    
    if (command.includes('نعم') || command.includes('تأكيد') || command.includes('موافق')) {
      // Complete transaction
      const newTransaction: Transaction = {
        beneficiary,
        amount,
        purpose,
        timestamp: new Date()
      };
      
      setTransactions(prev => [...prev, newTransaction]);
      
      speak(`تم تنفيذ التحويل بنجاح. تم تحويل ${amount} ريال إلى ${beneficiary}. رصيدك الجديد هو ${balance - amount} ريال`);
      
      toast({
        title: "تم التحويل بنجاح",
        description: `تم تحويل ${amount} ريال إلى ${beneficiary}`,
      });
      
      setCurrentStep('completed');
      
      // Reset for new transaction
      setTimeout(() => {
        setBeneficiary('');
        setAmount(0);
        setPurpose('');
        speak("هل تريد إجراء تحويل آخر؟ قل نعم للمتابعة أو لا للخروج");
        setTimeout(() => {
          startListening();
        }, 4000);
      }, 5000);
      
    } else if (command.includes('لا') || command.includes('إلغاء') || command.includes('توقف')) {
      speak("تم إلغاء عملية التحويل");
      setCurrentStep('balance');
      setBeneficiary('');
      setAmount(0);
      setPurpose('');
      
      setTimeout(() => {
        startBalanceStep();
      }, 3000);
    } else {
      speak("يرجى قول نعم للتأكيد أو لا للإلغاء");
      setTimeout(() => {
        startListening();
      }, 3000);
    }
  };

  const processCompletedStep = (transcript: string) => {
    const command = transcript.toLowerCase();
    
    if (command.includes('نعم') || command.includes('تحويل')) {
      startBalanceStep();
    } else {
      speak("شكراً لاستخدام النظام المصرفي الصوتي. مع السلامة");
      setIsActive(false);
      stopListening();
    }
  };

  // Process voice commands
  useEffect(() => {
    if (result && result.transcript && result.transcript.trim() && result.isFinal) {
      const transcript = result.transcript.trim();
      console.log(`Processing voice command in step ${currentStep}:`, transcript);
      
      // Stop listening
      stopListening();
      
      // Check for global stop command
      if (transcript.toLowerCase().includes('توقف') || transcript.toLowerCase().includes('إيقاف')) {
        speak("تم إيقاف النظام المصرفي الصوتي");
        setIsActive(false);
        resetResult();
        return;
      }
      
      // Process based on current step
      switch (currentStep) {
        case 'beneficiary':
          processBeneficiaryStep(transcript);
          break;
        case 'amount':
          processAmountStep(transcript);
          break;
        case 'purpose':
          processPurposeStep(transcript);
          break;
        case 'confirmation':
          processConfirmationStep(transcript);
          break;
        case 'completed':
          processCompletedStep(transcript);
          break;
      }
      
      resetResult();
    }
  }, [result?.isFinal, result?.transcript, currentStep]);

  const getStepDescription = () => {
    switch (currentStep) {
      case 'balance':
        return 'عرض الرصيد';
      case 'beneficiary':
        return 'انتظار اسم المستفيد';
      case 'amount':
        return 'انتظار المبلغ';
      case 'purpose':
        return 'انتظار الغرض';
      case 'confirmation':
        return 'انتظار التأكيد';
      case 'completed':
        return 'تم التحويل';
      default:
        return 'غير نشط';
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 flex items-center justify-center">
      <div className="max-w-2xl w-full">
        <Card className="shadow-elevated">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold text-primary">
              النظام المصرفي الصوتي
            </CardTitle>
            <p className="text-lg text-muted-foreground mt-2">
              للمستخدمين ذوي الإعاقة البصرية
            </p>
          </CardHeader>
          
          <CardContent className="space-y-8">
            {/* Voice Status */}
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className={`p-6 rounded-full ${isListening ? 'bg-red-500/20 animate-pulse' : isSpeaking ? 'bg-blue-500/20' : 'bg-primary/20'}`}>
                  {isListening ? (
                    <Mic className="h-12 w-12 text-red-500" />
                  ) : (
                    <Volume2 className="h-12 w-12 text-primary" />
                  )}
                </div>
              </div>
              
              <div>
                <p className="text-xl font-semibold">
                  {isListening ? 'أستمع...' : isSpeaking ? 'أتحدث...' : 'جاهز'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {getStepDescription()}
                </p>
              </div>
            </div>

            {/* Current Transaction Info */}
            {(beneficiary || amount > 0) && (
              <div className="bg-muted p-6 rounded-lg space-y-3">
                <h3 className="font-semibold text-lg">معلومات التحويل الحالي:</h3>
                {beneficiary && (
                  <p><span className="font-medium">المستفيد:</span> {beneficiary}</p>
                )}
                {amount > 0 && (
                  <p><span className="font-medium">المبلغ:</span> {amount} ريال</p>
                )}
                {purpose && (
                  <p><span className="font-medium">الغرض:</span> {purpose}</p>
                )}
              </div>
            )}

            {/* Balance Display */}
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-6 rounded-lg border border-primary/20">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">الرصيد الحالي</p>
                <p className="text-3xl font-bold text-primary">{balance.toLocaleString()} ريال</p>
              </div>
            </div>

            {/* Instructions */}
            <div className="text-center text-sm text-muted-foreground space-y-2">
              <p>النظام يعمل بالصوت فقط - لا حاجة لأي أزرار</p>
              <p>قل "توقف" في أي وقت لإيقاف النظام</p>
            </div>

            {/* Recent Transactions */}
            {transactions.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold">آخر التحويلات:</h3>
                <div className="space-y-2">
                  {transactions.slice(-3).map((transaction, index) => (
                    <div key={index} className="bg-muted p-3 rounded text-sm">
                      <p>{transaction.amount} ريال إلى {transaction.beneficiary}</p>
                      <p className="text-xs text-muted-foreground">
                        {transaction.timestamp.toLocaleTimeString('ar-SA')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VoiceBankingInterface;