import React, { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useTTS } from '@/hooks/useTTS';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import AuthForm from '@/components/AuthForm';
import BankingDashboard from '@/components/BankingDashboard';

const Index = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [voiceActive, setVoiceActive] = useState(false);
  const [activeCommand, setActiveCommand] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [waitingForService, setWaitingForService] = useState(false);
  const [currentView, setCurrentView] = useState<'dashboard' | 'transactions'>('dashboard');
  
  const { toast } = useToast();
  const { speak, isSpeaking, isSupported: ttsSupported } = useTTS();
  const { 
    isListening, 
    result, 
    startListening, 
    stopListening, 
    isSupported: speechSupported,
    resetResult
  } = useSpeechRecognition({ 
    continuous: true, 
    interimResults: true,
    lang: 'ar-SA' // Set Arabic language for speech recognition
  });

  // Initialize auth state
  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchUserProfile(session.user.id);
        } else {
          setUserProfile(null);
        }
        setIsLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserProfile(session.user.id);
      }
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      setUserProfile(data);
    } catch (error: any) {
      console.error('Error fetching user profile:', error);
    }
  };

  const fetchAndReadTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(1); // Only get the most recent transaction

      if (error) throw error;
      
      if (data && data.length > 0) {
        const transaction = data[0]; // Get the first (most recent) transaction
        
        const type = transaction.transaction_type === 'transfer' ? 'تحويل' : 
                    transaction.transaction_type === 'deposit' ? 'إيداع' : 'معاملة';
        const amount = transaction.amount.toFixed(2);
        const status = transaction.status === 'completed' ? 'مكتمل' : 
                      transaction.status === 'pending' ? 'قيد الانتظار' : 'فاشل';
        
        let transactionText = `آخر معاملة لك هي: ${type} بمبلغ ${amount} ريال سعودي، الحالة: ${status}. `;
        
        if (transaction.recipient_name) {
          transactionText += `المُرسل إليه: ${transaction.recipient_name}. `;
        }
        
        if (transaction.description) {
          transactionText += `الوصف: ${transaction.description}. `;
        }
        
        transactionText += "هل تريد المزيد من التفاصيل؟";
        speak(transactionText);
      } else {
        speak("لا توجد معاملات حديثة في حسابك");
      }
    } catch (error: any) {
      console.error('Error fetching transactions:', error);
      speak("عذراً، حدث خطأ في استخراج المعاملات");
    }
  };

  // Auto-start voice interface for accessibility (no button required)
  useEffect(() => {
    if (user && ttsSupported && speechSupported && !voiceActive) {
      setVoiceActive(true);
      setTimeout(() => {
        speak("أهلاً وسهلاً بك في النظام المصرفي الصوتي للمكفوفين. المساعد الصوتي نشط الآن. يمكنك أن تقول: اعرض الرصيد، أو تحويل أموال، أو اعرض المعاملات");
        setTimeout(() => {
          startListening();
        }, 5000); // Longer delay for complete Arabic message
      }, 1000);
    }
  }, [user, ttsSupported, speechSupported, voiceActive]);

  // Auto-refresh services every 5 seconds if no voice input
  useEffect(() => {
    if (user && voiceActive && !isListening && !isSpeaking && !waitingForService) {
      const interval = setInterval(() => {
        speak("يمكنك أن تقول: اعرض الرصيد، أو تحويل أموال، أو اعرض المعاملات");
        setTimeout(() => {
          if (!isListening && !isSpeaking) {
            startListening();
          }
        }, 4000);
      }, 10000); // Refresh every 10 seconds

      return () => clearInterval(interval);
    }
  }, [user, voiceActive, isListening, isSpeaking, waitingForService]);

  // Process voice commands with improved Arabic recognition
  useEffect(() => {
    if (result?.isFinal && result.transcript.length > 0) {
      const command = result.transcript.toLowerCase().trim();
      console.log('Voice command received:', command);
      
      let response = '';
      let newActiveCommand = null;
      
      // Check if waiting for service confirmation
      if (waitingForService) {
        if (command.includes('لا') || command.includes('no') || command.includes('كلا') || 
            command.includes('لاء') || command.includes('ما اريد') || command.includes('ما ابي')) {
          response = "شكرًا لك، نحن دائمًا في خدمتك.";
          setWaitingForService(false);
          
          // Auto-close microphone after thank you message
          setTimeout(() => {
            if (isListening) {
              stopListening();
            }
            setVoiceActive(false);
          }, 4000); // Increased delay to ensure the message finishes
        } else if (command.includes('نعم') || command.includes('yes') || command.includes('ايوة') ||
                   command.includes('اي') || command.includes('أجل') || command.includes('اريد')) {
          response = "ماذا تريد أن تفعل؟ يمكنك أن تقول: تحويل أموال، أو اعرض المعاملات";
          setWaitingForService(false);
        } else {
          response = "يرجى قول نعم أو لا. هل تود خدمة أخرى؟";
        }
      } else {
        // Enhanced Arabic command recognition with multiple variations
        if (command.includes('رصيد') || command.includes('الرصيد') || command.includes('balance') || 
            command.includes('الحساب') || command.includes('مالي') || command.includes('فلوس')) {
          if (userProfile?.balance !== undefined) {
            // Format balance for Arabic speech without currency symbol
            const balanceAmount = userProfile.balance.toFixed(2);
            response = `رصيدك الحالي هو ${balanceAmount} ريال سعودي`;
            console.log('Reading balance:', balanceAmount, 'Original balance:', userProfile.balance);
          } else {
            response = "جاري التحقق من رصيد حسابك الآن";
          }
          newActiveCommand = 'check_balance';
        } else if (command.includes('تحويل') || command.includes('إرسال') || command.includes('transfer') ||
                   command.includes('حول') || command.includes('ارسل') || command.includes('اعطي')) {
          response = "حسناً، سأنقلك إلى صفحة التحويل الآن";
          newActiveCommand = 'transfer_money';
          setTimeout(() => {
            navigate('/transfer');
          }, 2000); // Navigate after speaking the response
        } else if (command.includes('معاملات') || command.includes('تاريخ') || command.includes('transaction') ||
                   command.includes('عمليات') || command.includes('حركات') || command.includes('سجل')) {
          response = "سأعرض لك تاريخ المعاملات وأقرأها عليك";
          newActiveCommand = 'view_transactions';
          setCurrentView('transactions');
          // Fetch and read transactions after a short delay
          setTimeout(() => {
            fetchAndReadTransactions();
          }, 3000);
        } else if (command.includes('مساعدة') || command.includes('خيارات') || command.includes('help') ||
                   command.includes('ساعدني') || command.includes('ايش اقدر') || command.includes('وش اقدر')) {
          response = "يمكنك أن تقول: اعرض الرصيد، أو تحويل أموال، أو اعرض المعاملات. ماذا تريد أن تفعل؟";
        } else {
          response = "عذراً، لم أفهم طلبك بوضوح. يمكنك أن تقول: اعرض الرصيد، أو تحويل أموال، أو اعرض المعاملات";
        }
        
        // Only add follow-up question for balance command, not for transfer or transactions
        if (newActiveCommand === 'check_balance') {
          setTimeout(() => {
            speak("هل تود خدمة أخرى؟");
            setWaitingForService(true);
          }, 3000); // Wait for the main response to finish
        }
      }
      
      if (response) {
        speak(response);
        setActiveCommand(newActiveCommand);
        
        // Clear command after showing it
        setTimeout(() => {
          setActiveCommand(null);
        }, 5000);
      }
      
      resetResult();
    }
  }, [result, speak, resetResult, userProfile?.balance, waitingForService]);

  const handleVoiceCommand = (command: string) => {
    if (command === 'start_listening') {
      if (!voiceActive) {
        setVoiceActive(true);
        speak("مرحباً بك في البنك الصوتي. يمكنك أن تقول: اعرض الرصيد، أو تحويل أموال، أو اعرض المعاملات");
      }
      setTimeout(() => {
        startListening();
      }, 2500); // Longer delay for Arabic speech
    } else if (command === 'stop_listening') {
      stopListening();
      setVoiceActive(false);
      speak("تم إيقاف المساعد الصوتي مؤقتاً. اضغط على الزر لتفعيله مرة أخرى");
    }
  };

  const handleAuthSuccess = () => {
    toast({
      title: "مرحباً!",
      description: "تم تسجيل الدخول بنجاح.",
    });
  };

  const handleLogout = async () => {
    setVoiceActive(false);
    stopListening();
    
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: "خطأ",
        description: "فشل في تسجيل الخروج",
        variant: "destructive",
      });
    } else {
      toast({
        title: "تسجيل الخروج",
        description: "تم تسجيل الخروج بنجاح.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <BankingDashboard 
      user={user} 
      onLogout={handleLogout}
      activeCommand={activeCommand}
      currentView={currentView}
      onViewChange={setCurrentView}
    />
  );
};

export default Index;
