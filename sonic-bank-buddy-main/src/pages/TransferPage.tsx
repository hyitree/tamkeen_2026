import React, { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import AuthForm from '@/components/AuthForm';
import TransferInterface from '@/components/TransferInterface';

const TransferPage = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Initialize auth state
  useEffect(() => {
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
      toast({
        title: "خطأ",
        description: "فشل في تحميل معلومات المستخدم",
        variant: "destructive",
      });
    }
  };

  const handleTransferComplete = () => {
    fetchUserProfile(user!.id);
    toast({
      title: "تم التحويل بنجاح",
      description: "تم تحديث رصيدك",
    });
  };

  const handleAuthSuccess = () => {
    toast({
      title: "مرحباً!",
      description: "تم تسجيل الدخول بنجاح.",
    });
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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            العودة للرئيسية
          </Button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold">تحويل الأموال</h1>
            <p className="text-sm text-muted-foreground">
              {userProfile?.full_name} - {userProfile?.account_number}
            </p>
          </div>
        </div>
      </div>

      {/* Transfer Interface */}
      {userProfile && (
        <TransferInterface
          user={user}
          userBalance={userProfile.balance}
          onTransferComplete={handleTransferComplete}
        />
      )}
    </div>
  );
};

export default TransferPage;