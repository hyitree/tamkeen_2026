import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Send, CreditCard, User, MessageCircle, Mic } from 'lucide-react';
import VoiceInterface from '@/components/VoiceInterface';
import OTPInterface from '@/components/OTPInterface';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTTS } from '@/hooks/useTTS';

interface TransferInterfaceProps {
  user: any;
  userBalance: number;
  onTransferComplete: () => void;
}

const TransferInterface: React.FC<TransferInterfaceProps> = ({ 
  user, 
  userBalance, 
  onTransferComplete 
}) => {
  const [recipientAccount, setRecipientAccount] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceStep, setVoiceStep] = useState<'idle' | 'name' | 'amount' | 'purpose' | 'confirmation'>('idle');
  const { toast } = useToast();
  
  // Voice functionality - enable continuous mode for voice assistant
  const { result, isListening, startListening, stopListening, resetResult } = useSpeechRecognition({
    continuous: true, // Enable continuous mode for voice assistant
    interimResults: true,
    lang: 'ar-SA'
  });
  const { speak, stop: stopTTS } = useTTS();
  const [showSuccess, setShowSuccess] = useState(false);
  const [voiceTimeout, setVoiceTimeout] = useState<NodeJS.Timeout | null>(null);

  // Auto-start voice guidance when user clicks anywhere (for blind users)
  useEffect(() => {
    console.log('=== TRANSFER AUTO-START ===');
    console.log('userBalance:', userBalance);
    console.log('voiceActive:', voiceActive);
    console.log('showSuccess:', showSuccess);
    
    if (userBalance !== undefined && !showSuccess && !voiceActive) {
      console.log('Setting up click listener for voice activation');
      
      // Function to start voice when user clicks anywhere
      const handleClick = () => {
        console.log('User clicked - starting voice assistant');
        setVoiceActive(true);
        setVoiceStep('name');
        
        const balanceMessage = `مرحباً بك في صفحة التحويل. رصيدك الحالي هو ${userBalance.toFixed(2)} ريال سعودي. ما اسم المرسل إليه الذي تريد التحويل إليه؟`;
        speak(balanceMessage);
        
        // Start listening after speaking
        setTimeout(() => {
          console.log('Starting to listen for name');
          startListening();
        }, 7000); // وقت أطول للكلام العربي
        
        // Remove the click listener after first use
        document.removeEventListener('click', handleClick);
      };
      
      // Add click listener to entire document
      document.addEventListener('click', handleClick);
      
      // Speak welcome message immediately
      setTimeout(() => {
        speak(`مرحباً بك في صفحة التحويل. انقر في أي مكان لبدء المساعد الصوتي`);
      }, 1000);
      
      // Cleanup function
      return () => {
        document.removeEventListener('click', handleClick);
      };
    }
  }, [userBalance]);

  // Helper function to speak and then automatically start listening
  const speakAndListen = (message: string, listenDelay: number = 4000) => {
    console.log('speakAndListen called with message:', message);
    speak(message);
    
    // Automatically start listening after TTS finishes
    setTimeout(() => {
      if (voiceActive) {
        console.log('Auto-starting listening after TTS');
        try {
          // Make sure to stop any existing recognition first
          if (isListening) {
            stopListening();
            // Small delay before starting again
            setTimeout(() => {
              startListening();
              console.log('Speech recognition started successfully');
            }, 500);
          } else {
            startListening();
            console.log('Speech recognition started successfully');
          }
          
          // Set timeout to stop if no response
          const timeout = setTimeout(() => {
            console.log('Voice timeout reached - asking user to try again');
            if (typeof stopListening === 'function') {
              stopListening();
            }
            // Don't stop voice assistant, just ask to repeat
            speak("لم أسمع إجابة. يرجى المحاولة مرة أخرى");
            setTimeout(() => {
              if (voiceActive) {
                startListening();
              }
            }, 3000);
          }, 25000); // Much longer timeout
          setVoiceTimeout(timeout);
        } catch (error) {
          console.error('Error starting auto-listening:', error);
        }
      }
    }, listenDelay);
  };

  // Voice command processing - SAME AS MAIN PAGE (WORKING VERSION)
  useEffect(() => {
    if (result?.isFinal && result.transcript.length > 0) {
      const transcript = result.transcript.trim();
      console.log('=== VOICE COMMAND RECEIVED ===');
      console.log('Transcript:', transcript);
      console.log('Voice Active:', voiceActive);
      console.log('Voice Step:', voiceStep);
      
      if (!voiceActive) {
        console.log('Voice not active, ignoring');
        resetResult();
        return;
      }

      // Clear any existing timeout when user speaks
      if (voiceTimeout) {
        clearTimeout(voiceTimeout);
        setVoiceTimeout(null);
      }

      const command = transcript.toLowerCase();
      let response = '';
      let shouldListen = false;

      // Check for stop command first
      if (command.includes('توقف') || command.includes('إيقاف') || command.includes('stop') || command.includes('إلغاء')) {
        response = "تم إيقاف المساعد الصوتي";
        setVoiceActive(false);
        setVoiceStep('idle');
        if (typeof stopListening === 'function') {
          stopListening();
        }
        stopTTS();
        speak(response);
        resetResult();
        return;
      }

      // Step 1: Process name
      if (voiceStep === 'name') {
        console.log('*** PROCESSING NAME ***');
        
        // Clean the transcript and extract name
        let cleanName = transcript;
        cleanName = cleanName.replace(/او اعرض المعاملات تحويل اموال/gi, '');
        cleanName = cleanName.replace(/تحويل اموال/gi, '');
        cleanName = cleanName.replace(/اعرض المعاملات/gi, '');
        cleanName = cleanName.trim();
        
        console.log('Cleaned name:', cleanName);
        
        if (cleanName && cleanName.length >= 2) {
          console.log('*** NAME ACCEPTED:', cleanName);
          setRecipientName(cleanName);
          setRecipientAccount(`ACC${Math.floor(Math.random() * 1000000000).toString().padStart(9, '0')}`);
          response = `تم تسجيل اسم ${cleanName}. كم المبلغ الذي تريد تحويله؟`;
          setVoiceStep('amount');
          shouldListen = true;
        } else {
          response = "لم أستطع فهم الاسم. يرجى قول الاسم مرة أخرى";
          shouldListen = true;
        }
      } 
      // Step 2: Process amount
      else if (voiceStep === 'amount') {
        console.log('*** PROCESSING AMOUNT ***');
        const amountMatch = command.match(/(\d+\.?\d*)/);
        if (amountMatch) {
          const transferAmount = parseFloat(amountMatch[1]);
          console.log('*** AMOUNT FOUND:', transferAmount);
          
          if (transferAmount <= 0) {
            response = "المبلغ غير صحيح. يرجى قول مبلغ صحيح";
            shouldListen = true;
          } else if (transferAmount > userBalance) {
            response = `المبلغ أكبر من رصيدك المتاح وهو ${userBalance.toFixed(2)} ريال. يرجى قول مبلغ أقل`;
            shouldListen = true;
          } else {
            setAmount(amountMatch[1]);
            response = `تم تسجيل المبلغ ${transferAmount} ريال. ما هو سبب التحويل؟ الأهل والأصدقاء، شراء البضائع، المصاريف التعليمية، أو الطعام والمشروبات`;
            setVoiceStep('purpose');
            shouldListen = true;
          }
        } else {
          response = "لم أستطع فهم المبلغ. يرجى قول الرقم بوضوح";
          shouldListen = true;
        }
      } 
      // Step 3: Process purpose
      else if (voiceStep === 'purpose') {
        console.log('*** PROCESSING PURPOSE ***');
        console.log('Command received:', command);
        console.log('Original transcript:', transcript);
        
        let purpose = '';
        if (command.includes('أهل') || command.includes('أصدقاء') || command.includes('عائلة') || command.includes('أسرة') || 
            command.includes('اهل') || command.includes('اصدقاء') || command.includes('الاهل') || command.includes('الاصدقاء') ||
            command.includes('عيلة') || command.includes('أقارب') || command.includes('اقارب')) {
          purpose = 'الأهل والأصدقاء';
        } else if (command.includes('شراء') || command.includes('بضائع') || command.includes('سلع') || command.includes('منتجات') ||
                   command.includes('تسوق') || command.includes('مشتريات') || command.includes('بضاعة') || command.includes('سوق')) {
          purpose = 'شراء البضائع';
        } else if (command.includes('تعليم') || command.includes('دراسة') || command.includes('مدرسة') || command.includes('جامعة') ||
                   command.includes('تعلم') || command.includes('درس') || command.includes('مصروف') || command.includes('مصاريف')) {
          purpose = 'المصاريف التعليمية';
        } else if (command.includes('طعام') || command.includes('مشروبات') || command.includes('أكل') || command.includes('شراب') ||
                   command.includes('اكل') || command.includes('شرب') || command.includes('مطعم') || command.includes('وجبة')) {
          purpose = 'الطعام والمشروبات';
        }
        
        console.log('Purpose detected:', purpose);
        
        if (purpose) {
          setDescription(purpose);
          response = `ملخص التحويل: ستحول ${amount} ريال إلى ${recipientName} لغرض ${purpose}. هل تريد تأكيد التحويل؟ قل نعم أو لا`;
          setVoiceStep('confirmation');
          shouldListen = true;
        } else {
          response = "لم أفهم الغرض. يرجى اختيار واحد من: الأهل والأصدقاء، شراء البضائع، المصاريف التعليمية، أو الطعام والمشروبات";
          shouldListen = true;
        }
      }
      // Step 4: Process confirmation
      else if (voiceStep === 'confirmation') {
        console.log('*** PROCESSING CONFIRMATION ***');
        if (command.includes('نعم') || command.includes('موافق') || command.includes('أجل') || command.includes('تأكيد')) {
          response = "جاري تنفيذ التحويل...";
          setVoiceStep('idle');
          setVoiceActive(false);
          
          // Process transfer immediately
          handleTransfer(new Event('submit') as any);
          
        } else if (command.includes('لا') || command.includes('إلغاء') || command.includes('كلا')) {
          response = "تم إلغاء عملية التحويل";
          setVoiceStep('idle');
          setVoiceActive(false);
          speak(response);
          resetResult();
          return;
        } else {
          response = "لم أفهم إجابتك. قل نعم لتأكيد التحويل أو لا لإلغائه";
          shouldListen = true;
        }
      }
      
      // Speak response and continue listening if needed
      if (response) {
        console.log('*** SPEAKING:', response);
        speak(response);
        if (shouldListen) {
          setTimeout(() => {
            if (voiceActive) {
              try {
                startListening();
                // Set timeout to ask user to try again
                const timeout = setTimeout(() => {
                  console.log('Voice timeout reached - asking user to try again');
                  if (typeof stopListening === 'function') {
                    stopListening();
                  }
                  // Don't stop voice assistant, just ask to repeat  
                  speak("لم أسمع إجابة. يرجى المحاولة مرة أخرى");
                  setTimeout(() => {
                    if (voiceActive) {
                      startListening();
                    }
                  }, 3000);
                }, 25000); // Much longer timeout
                setVoiceTimeout(timeout);
              } catch (error) {
                console.error('Error starting listening:', error);
              }
            }
          }, 4000);
        }
      }
      
      resetResult();
    }
  }, [result?.isFinal, result?.transcript, voiceStep, voiceActive]); // Same dependency pattern as main page

  const handleVoiceCommand = (command: string) => {
    console.log('Voice command received:', command);
    if (command === 'start_listening') {
      if (!voiceActive) {
        console.log('Starting voice interface from command');
        setVoiceActive(true);
        const balanceMessage = `رصيدك الحالي هو ${userBalance.toFixed(2)} ريال سعودي. ما اسم المرسل إليه الذي تريد التحويل إليه؟`;
        speak(balanceMessage);
        setVoiceStep('name');
        setTimeout(() => {
          try {
            startListening();
            // Set much longer timeout
            const timeout = setTimeout(() => {
              console.log('Voice timeout reached - asking user to try again');
              if (typeof stopListening === 'function') {
                stopListening();
              }
              // Don't stop voice assistant, just ask to repeat
              speak("لم أسمع إجابة. يرجى المحاولة مرة أخرى");
              setTimeout(() => {
                if (voiceActive) {
                  startListening();
                }
              }, 3000);
            }, 25000); // Much longer timeout
            setVoiceTimeout(timeout);
          } catch (error) {
            console.error('Error starting listening:', error);
          }
        }, 8000);
      } else {
        try {
          if (!isListening) {
            startListening();
            // Set much longer timeout
            const timeout = setTimeout(() => {
              console.log('Voice timeout reached - asking user to try again');
              if (typeof stopListening === 'function') {
                stopListening();
              }
              // Don't stop voice assistant, just ask to repeat
              speak("لم أسمع إجابة. يرجى المحاولة مرة أخرى");
              setTimeout(() => {
                if (voiceActive) {
                  startListening();
                }
              }, 3000);
            }, 25000); // Much longer timeout
            setVoiceTimeout(timeout);
          }
        } catch (error) {
          console.error('Error restarting listening:', error);
        }
      }
    } else if (command === 'stop_listening') {
      try {
        stopListening();
      } catch (error) {
        console.log('No active recognition to stop');
      }
      setVoiceActive(false);
      setVoiceStep('idle');
      speak("تم إيقاف المساعد الصوتي");
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const transferAmount = parseFloat(amount);
    
    if (!recipientAccount || !amount || transferAmount <= 0) {
      const errorMsg = "يرجى ملء جميع الحقول المطلوبة";
      toast({
        title: "خطأ",
        description: errorMsg,
        variant: "destructive",
      });
      if (voiceActive) {
        speak(errorMsg);
      }
      return;
    }

    if (transferAmount > userBalance) {
      const errorMsg = "الرصيد غير كافي للتحويل";
      toast({
        title: "خطأ",
        description: errorMsg,
        variant: "destructive",
      });
      if (voiceActive) {
        speak(errorMsg);
      }
      return;
    }

    setIsLoading(true);

    try {
      // Create transfer transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          transaction_type: 'transfer',
          amount: transferAmount,
          recipient_account: recipientAccount,
          recipient_name: recipientName || 'غير محدد',
          description: description || 'تحويل مالي',
          status: 'completed'
        });

      if (transactionError) throw transactionError;

      // Update balance
      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ 
          balance: userBalance - transferAmount 
        })
        .eq('user_id', user.id);

      if (balanceError) throw balanceError;

      const successMsg = `تم تحويل ${transferAmount} ريال إلى ${recipientName || recipientAccount} بنجاح`;
      
      // Show success page
      setShowSuccess(true);
      setVoiceActive(false);
      
      toast({
        title: "تم التحويل بنجاح",
        description: successMsg,
      });

      // Step 5: Say success
      speak("تم التحويل بنجاح. سيتم العودة إلى الصفحة الرئيسية");
      
      // Auto-return to home after 5 seconds
      setTimeout(() => {
        // Clear form before navigating away
        setRecipientAccount('');
        setRecipientName('');
        setAmount('');
        setDescription('');
        window.location.href = '/dashboard';
      }, 5000);
      
      onTransferComplete();
    } catch (error: any) {
      console.error('Error processing transfer:', error);
      const errorMsg = "فشل في إتمام عملية التحويل. يرجى المحاولة مرة أخرى";
      toast({
        title: "خطأ في التحويل",
        description: errorMsg,
        variant: "destructive",
      });
      if (voiceActive) {
        speak(errorMsg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Success page
  if (showSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="shadow-elevated max-w-md w-full">
          <CardContent className="text-center p-8">
            <div className="bg-green-100 p-4 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-green-600 mb-4">تم التحويل بنجاح</h2>
            <p className="text-muted-foreground mb-6">
              تم تحويل {formatCurrency(parseFloat(amount))} إلى {recipientName} بنجاح
            </p>
            <div className="bg-muted p-4 rounded-lg mb-6">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>المستفيد:</span>
                  <span className="font-semibold">{recipientName || 'غير محدد'}</span>
                </div>
                <div className="flex justify-between">
                  <span>رقم الحساب:</span>
                  <span className="font-semibold font-mono" dir="ltr">{recipientAccount || 'غير محدد'}</span>
                </div>
                <div className="flex justify-between">
                  <span>المبلغ:</span>
                  <span className="font-semibold">{amount ? formatCurrency(parseFloat(amount)) : '0 ريال'}</span>
                </div>
                <div className="flex justify-between">
                  <span>الغرض:</span>
                  <span className="font-semibold">{description || 'غير محدد'}</span>
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              سيتم العودة إلى الصفحة الرئيسية خلال 5 ثوانٍ...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto">
        <Card className="shadow-elevated">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-primary/10 p-3 rounded-full">
                <Send className="h-8 w-8 text-primary" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">تحويل الأموال</CardTitle>
            <CardDescription>
              أرسل الأموال إلى أي حساب بأمان وسرعة
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Balance Display */}
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-4 rounded-lg border border-primary/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                  <span className="text-sm text-muted-foreground">الرصيد المتاح</span>
                </div>
                <span className="text-2xl font-bold text-primary">
                  {formatCurrency(userBalance)}
                </span>
              </div>
            </div>

            {/* Transfer Form */}
            <form onSubmit={handleTransfer} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="recipientAccount" className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  رقم الحساب المُرسل إليه *
                </Label>
                <Input
                  id="recipientAccount"
                  value={recipientAccount}
                  onChange={(e) => setRecipientAccount(e.target.value)}
                  placeholder="ACC123456789"
                  required
                  dir="ltr"
                  className="text-left font-mono"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="recipientName" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  اسم المُرسل إليه
                </Label>
                <Input
                  id="recipientName"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="أحمد محمد"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount" className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  المبلغ (ريال سعودي) *
                </Label>
                <Input
                  id="amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="100.00"
                  min="0.01"
                  step="0.01"
                  required
                  dir="ltr"
                  className="text-left text-lg font-semibold"
                />
                {amount && (
                  <p className="text-sm text-muted-foreground">
                    سيتم خصم {formatCurrency(parseFloat(amount) || 0)} من حسابك
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4" />
                  وصف التحويل
                </Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="سبب التحويل أو ملاحظة"
                />
              </div>

              {/* Transfer Summary */}
              {amount && parseFloat(amount) > 0 && (
                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <h4 className="font-semibold">ملخص التحويل</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>المبلغ:</span>
                      <span className="font-semibold">{formatCurrency(parseFloat(amount))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>الرصيد بعد التحويل:</span>
                      <span className="font-semibold">
                        {formatCurrency(userBalance - parseFloat(amount))}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={!recipientAccount || !amount || parseFloat(amount) <= 0 || isLoading}
                className="w-full"
                variant="banking"
                size="lg"
              >
                <Send className="h-4 w-4 mr-2" />
                {isLoading ? 'جاري التحويل...' : 'تحويل الأموال'}
              </Button>
            </form>

          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TransferInterface;