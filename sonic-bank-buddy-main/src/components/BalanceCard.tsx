import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface BalanceCardProps {
  balance: number;
  isHighlighted?: boolean;
}

const BalanceCard: React.FC<BalanceCardProps> = ({ balance, isHighlighted = false }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <Card className={`shadow-elevated transition-all ${
      isHighlighted ? 'ring-2 ring-primary shadow-voice' : ''
    }`}>
      <CardHeader className="flex flex-row items-center space-y-0 pb-2">
        <CardTitle className="text-xl font-medium">رصيد الحساب</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-4xl font-bold text-success">
          {formatCurrency(balance)}
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          الرصيد المتاح بالريال السعودي
        </p>
      </CardContent>
    </Card>
  );
};

export default BalanceCard;