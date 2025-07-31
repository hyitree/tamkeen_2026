import React, { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CreditCard, 
  Send, 
  Receipt, 
  Eye, 
  Mic,
  Volume2,
  LogOut,
  User as UserIcon,
  TrendingUp,
  Clock,
  ChevronRight,
  ArrowLeft,
  Home,
  Settings
} from 'lucide-react';
import TransferMoney from './TransferMoney';
import TransactionHistory from './TransactionHistory';

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  account_number: string;
  balance: number;
  created_at: string;
}

interface Transaction {
  id: string;
  user_id: string;
  transaction_type: string;
  amount: number;
  recipient_name?: string;
  description?: string;
  status: string;
  created_at: string;
}

interface BankingDashboardProps {
  user: User;
  onLogout: () => void;
  activeCommand?: string | null;
  currentView?: 'dashboard' | 'transactions';
  onViewChange?: (view: 'dashboard' | 'transactions') => void;
}

type ViewType = 'dashboard' | 'transfer' | 'transactions';

const BankingDashboard: React.FC<BankingDashboardProps> = ({ 
  user, 
  onLogout, 
  activeCommand,
  currentView: externalCurrentView = 'dashboard',
  onViewChange
}) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<ViewType>(externalCurrentView);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchTransactions();
    }
  }, [user, currentView]);

  // Sync with external view changes
  useEffect(() => {
    setCurrentView(externalCurrentView);
  }, [externalCurrentView]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-SA', {
      month: 'short',
      day: 'numeric',
    });
  };

  const handleTransferComplete = () => {
    fetchProfile();
    fetchTransactions();
    setCurrentView('dashboard');
    onViewChange?.('dashboard');
  };

  const handleViewChange = (view: ViewType) => {
    setCurrentView(view);
    onViewChange?.(view as 'dashboard' | 'transactions');
  };

  const getActiveSection = () => {
    if (activeCommand === 'check_balance') return 'balance';
    if (activeCommand === 'transfer_money') return 'transfer';
    if (activeCommand === 'view_transactions') return 'transactions';
    return null;
  };

  if (loading || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background ios-safe-area-top ios-safe-area-bottom">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ios-blue mx-auto mb-4"></div>
          <p className="text-sm text-ios-gray2">جاري تحميل بياناتك...</p>
        </div>
      </div>
    );
  }

  if (currentView === 'transfer') {
    return (
      <div className="min-h-screen bg-ios-gray ios-safe-area-top ios-safe-area-bottom">
        {/* iOS-style Header */}
        <header className="bg-background/80 backdrop-blur-md border-b border-ios-gray3 sticky top-0 z-50">
          <div className="px-4 h-14 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleViewChange('dashboard')}
              className="p-2 text-ios-blue"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="font-semibold text-lg">تحويل أموال</h1>
            <div className="w-8"></div>
          </div>
        </header>

        <div className="p-4">
          <TransferMoney 
            user={user} 
            userBalance={profile.balance}
            onBack={() => setCurrentView('dashboard')}
            onTransferComplete={handleTransferComplete}
          />
        </div>
      </div>
    );
  }

  if (currentView === 'transactions') {
    return (
      <div className="min-h-screen bg-ios-gray ios-safe-area-top ios-safe-area-bottom">
        {/* iOS-style Header */}
        <header className="bg-background/80 backdrop-blur-md border-b border-ios-gray3 sticky top-0 z-50">
          <div className="px-4 h-14 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleViewChange('dashboard')}
              className="p-2 text-ios-blue"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="font-semibold text-lg">كشف الحساب</h1>
            <div className="w-8"></div>
          </div>
        </header>

        <div className="p-4">
          <TransactionHistory 
            user={user} 
            onBack={() => handleViewChange('dashboard')}
          />
        </div>
      </div>
    );
  }

  // Main Dashboard View - iPhone 13 Style
  return (
    <div className="min-h-screen bg-ios-gray ios-safe-area-top ios-safe-area-bottom">
      {/* iOS Status Bar Simulation */}
      <div className="h-11 bg-background flex items-center justify-between px-6 text-sm font-medium">
        <span>9:41</span>
        <div className="flex space-x-1 space-x-reverse">
          <div className="w-4 h-2 bg-foreground rounded-sm"></div>
          <div className="w-6 h-4 border-2 border-foreground rounded-sm"></div>
        </div>
      </div>

      {/* App Header */}
      <header className="bg-background px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="w-10 h-10 rounded-full bg-ios-blue/10 flex items-center justify-center">
              <UserIcon className="w-5 h-5 text-ios-blue" />
            </div>
            <div>
              <p className="font-semibold text-lg">مرحباً، {profile.full_name.split(' ')[0]}</p>
              <p className="text-xs text-ios-gray2">{profile.account_number}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onLogout}
            className="w-8 h-8 p-0 text-ios-gray2"
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-4 pb-24 space-y-4">
        {/* Balance Card - iPhone Style */}
        <Card className={`bg-gradient-to-br from-ios-blue to-ios-blue/80 text-white border-none shadow-ios-elevated ${
          getActiveSection() === 'balance' ? 'ring-2 ring-white/30 scale-105' : ''
        } transition-all duration-300`}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-white/70 text-sm">الرصيد المتاح</p>
                <p className="text-3xl font-bold">{formatCurrency(profile.balance)}</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
                <CreditCard className="w-6 h-6" />
              </div>
            </div>
            <div className="flex items-center space-x-2 space-x-reverse">
              <div className="w-2 h-2 rounded-full bg-ios-green animate-pulse"></div>
              <span className="text-xs text-white/80">المساعد الصوتي نشط</span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Card 
            className={`ios-card cursor-pointer active:scale-95 transition-transform ${
              getActiveSection() === 'transfer' ? 'ring-2 ring-ios-blue' : ''
            }`}
            onClick={() => handleViewChange('transfer')}
          >
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-ios-blue/10 flex items-center justify-center mx-auto mb-3">
                <Send className="w-6 h-6 text-ios-blue" />
              </div>
              <h3 className="font-semibold text-sm mb-1">تحويل أموال</h3>
              <p className="text-xs text-ios-gray2">إرسال أموال آمن</p>
            </CardContent>
          </Card>

          <Card 
            className={`ios-card cursor-pointer active:scale-95 transition-transform ${
              getActiveSection() === 'transactions' ? 'ring-2 ring-ios-blue' : ''
            }`}
            onClick={() => handleViewChange('transactions')}
          >
            <CardContent className="p-4 text-center">
              <div className="w-12 h-12 rounded-full bg-ios-green/10 flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-6 h-6 text-ios-green" />
              </div>
              <h3 className="font-semibold text-sm mb-1">كشف الحساب</h3>
              <p className="text-xs text-ios-gray2">عرض المعاملات</p>
            </CardContent>
          </Card>
        </div>

        {/* Voice Assistant Card */}
        <Card className="ios-card">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="w-10 h-10 rounded-full bg-ios-blue/10 flex items-center justify-center">
                <Volume2 className="w-5 h-5 text-ios-blue" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-sm">المساعد الصوتي</h3>
                <p className="text-xs text-ios-gray2">قل "اعرض الرصيد" أو "تحويل أموال"</p>
              </div>
              <div className="w-3 h-3 rounded-full bg-ios-green animate-pulse"></div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card className="ios-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">آخر المعاملات</CardTitle>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => handleViewChange('transactions')}
                className="text-ios-blue text-sm h-auto p-0"
              >
                عرض الكل
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {transactions.length === 0 ? (
              <div className="text-center py-6">
                <Clock className="w-12 h-12 text-ios-gray4 mx-auto mb-3" />
                <p className="text-sm text-ios-gray2">لا توجد معاملات حديثة</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.slice(0, 3).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between py-2">
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        transaction.transaction_type === 'transfer' ? 'bg-ios-red/10' : 'bg-ios-green/10'
                      }`}>
                        {transaction.transaction_type === 'transfer' ? (
                          <Send className="w-4 h-4 text-ios-red" />
                        ) : (
                          <TrendingUp className="w-4 h-4 text-ios-green" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {transaction.transaction_type === 'transfer' 
                            ? transaction.recipient_name || 'تحويل'
                            : 'إيداع'
                          }
                        </p>
                        <p className="text-xs text-ios-gray2">
                          {formatDate(transaction.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold text-sm ${
                        transaction.transaction_type === 'transfer' ? 'text-ios-red' : 'text-ios-green'
                      }`}>
                        {transaction.transaction_type === 'transfer' ? '-' : '+'}
                        {formatCurrency(transaction.amount)}
                      </p>
                      <Badge 
                        variant={transaction.status === 'completed' ? 'default' : 'secondary'}
                        className="text-xs h-4"
                      >
                        {transaction.status === 'completed' ? 'مكتمل' : 'معلق'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* iOS Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-md border-t border-ios-gray3 ios-safe-area-bottom">
        <div className="px-4 py-2">
          <div className="flex justify-center">
            <div className="w-32 h-1 bg-ios-gray4 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BankingDashboard;