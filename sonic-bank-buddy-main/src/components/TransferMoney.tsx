import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Send, ArrowLeft } from 'lucide-react';

interface TransferMoneyProps {
  user: any;
  userBalance: number;
  onBack: () => void;
  onTransferComplete: () => void;
}

const TransferMoney: React.FC<TransferMoneyProps> = ({ 
  user, 
  userBalance, 
  onBack, 
  onTransferComplete 
}) => {
  const [recipientAccount, setRecipientAccount] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const transferAmount = parseFloat(amount);
    
    if (!recipientAccount || !amount || transferAmount <= 0) {
      toast({
        title: "خطأ",
        description: "يرجى ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    if (transferAmount > userBalance) {
      toast({
        title: "خطأ",
        description: "الرصيد غير كافي للتحويل",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // إنشاء معاملة الإرسال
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

      // تحديث الرصيد
      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ 
          balance: userBalance - transferAmount 
        })
        .eq('user_id', user.id);

      if (balanceError) throw balanceError;

      toast({
        title: "تم التحويل بنجاح",
        description: `تم تحويل ${transferAmount} ريال إلى ${recipientName || recipientAccount}`,
      });

      // مسح النموذج
      setRecipientAccount('');
      setRecipientName('');
      setAmount('');
      setDescription('');
      
      onTransferComplete();
    } catch (error: any) {
      console.error('Error processing transfer:', error);
      toast({
        title: "خطأ في التحويل",
        description: "فشل في إتمام عملية التحويل. يرجى المحاولة مرة أخرى",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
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
            <div>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-6 w-6 text-primary" />
                تحويل الأموال
              </CardTitle>
              <CardDescription>
                قم بإرسال الأموال إلى حساب آخر بشكل آمن
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm text-muted-foreground">الرصيد المتاح</p>
            <p className="text-2xl font-bold text-success">
              {new Intl.NumberFormat('ar-SA', {
                style: 'currency',
                currency: 'SAR',
                minimumFractionDigits: 2,
              }).format(userBalance)}
            </p>
          </div>

          <form onSubmit={handleTransfer} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="recipientAccount">رقم الحساب المُرسل إليه *</Label>
              <Input
                id="recipientAccount"
                value={recipientAccount}
                onChange={(e) => setRecipientAccount(e.target.value)}
                placeholder="ACC123456789"
                required
                dir="ltr"
                className="text-left"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="recipientName">اسم المُرسل إليه</Label>
              <Input
                id="recipientName"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="أحمد محمد"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">المبلغ (ريال سعودي) *</Label>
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
                className="text-left"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">وصف التحويل</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="سبب التحويل أو ملاحظة"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1"
                variant="banking"
              >
                {isLoading ? 'جاري التحويل...' : 'تأكيد التحويل'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                disabled={isLoading}
              >
                إلغاء
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default TransferMoney;