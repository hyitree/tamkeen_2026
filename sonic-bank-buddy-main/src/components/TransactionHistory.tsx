import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, History, Search, Filter } from 'lucide-react';

interface Transaction {
  id: string;
  transaction_type: string;
  amount: number;
  recipient_account: string | null;
  recipient_name: string | null;
  description: string | null;
  status: string;
  created_at: string;
}

interface TransactionHistoryProps {
  user: any;
  onBack: () => void;
}

const TransactionHistory: React.FC<TransactionHistoryProps> = ({ user, onBack }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  useEffect(() => {
    fetchTransactions();
  }, [user]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchTerm, filterType]);

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTransactions(data || []);
    } catch (error: any) {
      console.error('Error fetching transactions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterTransactions = () => {
    let filtered = transactions;

    // تصفية حسب النوع
    if (filterType !== 'all') {
      filtered = filtered.filter(transaction => transaction.transaction_type === filterType);
    }

    // تصفية حسب البحث
    if (searchTerm) {
      filtered = filtered.filter(transaction =>
        transaction.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transaction.recipient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transaction.recipient_account?.includes(searchTerm)
      );
    }

    setFilteredTransactions(filtered);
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
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTransactionTypeText = (type: string) => {
    switch (type) {
      case 'deposit': return 'إيداع';
      case 'transfer': return 'تحويل';
      case 'withdrawal': return 'سحب';
      default: return type;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed': return 'مكتمل';
      case 'pending': return 'قيد الانتظار';
      case 'failed': return 'فاشل';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-success/10 text-success';
      case 'pending': return 'bg-warning/10 text-warning';
      case 'failed': return 'bg-destructive/10 text-destructive';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card className="shadow-elevated">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">جاري تحميل المعاملات...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="shadow-elevated">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onBack}
              className="p-1"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2">
                <History className="h-6 w-6 text-primary" />
                تاريخ المعاملات
              </CardTitle>
              <CardDescription>
                عرض جميع معاملاتك المالية وتفاصيلها
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* عناصر التحكم في البحث والتصفية */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="ابحث في المعاملات..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={filterType === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('all')}
              >
                جميع المعاملات
              </Button>
              <Button
                variant={filterType === 'transfer' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('transfer')}
              >
                التحويلات
              </Button>
              <Button
                variant={filterType === 'deposit' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilterType('deposit')}
              >
                الإيداعات
              </Button>
            </div>
          </div>

          {/* قائمة المعاملات */}
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <History className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                لم يتم العثور على معاملات
              </h3>
              <p className="text-muted-foreground">
                {searchTerm || filterType !== 'all' 
                  ? 'جرب البحث بكلمات أخرى أو تغيير المرشح'
                  : 'سيظهر تاريخ معاملاتك هنا عند إجراء أول معاملة'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTransactions.map((transaction) => (
                <Card key={transaction.id} className="border-l-4 border-l-primary/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-medium text-foreground">
                            {getTransactionTypeText(transaction.transaction_type)}
                          </h4>
                          <Badge className={getStatusColor(transaction.status)}>
                            {getStatusText(transaction.status)}
                          </Badge>
                        </div>
                        
                        {transaction.recipient_name && (
                          <p className="text-sm text-muted-foreground mb-1">
                            <span className="font-medium">المُرسل إليه:</span> {transaction.recipient_name}
                          </p>
                        )}
                        
                        {transaction.recipient_account && (
                          <p className="text-sm text-muted-foreground mb-1" dir="ltr">
                            <span className="font-medium" dir="rtl">رقم الحساب:</span> {transaction.recipient_account}
                          </p>
                        )}
                        
                        {transaction.description && (
                          <p className="text-sm text-muted-foreground mb-1">
                            <span className="font-medium">الوصف:</span> {transaction.description}
                          </p>
                        )}
                        
                        <p className="text-xs text-muted-foreground">
                          {formatDate(transaction.created_at)}
                        </p>
                      </div>
                      
                      <div className="text-left">
                        <span className={`text-xl font-bold ${
                          transaction.transaction_type === 'deposit' 
                            ? 'text-success' 
                            : 'text-destructive'
                        }`}>
                          {transaction.transaction_type === 'deposit' ? '+' : '-'}
                          {formatCurrency(transaction.amount)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TransactionHistory;