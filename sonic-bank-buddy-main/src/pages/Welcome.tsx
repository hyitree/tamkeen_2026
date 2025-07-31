import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Mic, CreditCard, Shield, Zap, ArrowRight, Volume2 } from 'lucide-react';


const Welcome = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Mic className="h-8 w-8" />,
      title: "المساعد الصوتي الذكي",
      description: "تفاعل مع حسابك المصرفي باستخدام الأوامر الصوتية"
    },
    {
      icon: <CreditCard className="h-8 w-8" />,
      title: "تحويلات فورية",
      description: "حول الأموال بسرعة وأمان إلى أي حساب"
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: "أمان متقدم",
      description: "تقنيات حماية متطورة لضمان أمان معاملاتك"
    },
    {
      icon: <Zap className="h-8 w-8" />,
      title: "سرعة فائقة",
      description: "معاملات سريعة وفورية بلا انتظار"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
      {/* Hero Section */}
      <div className="container mx-auto px-4 pt-12 pb-20">
        <div className="text-center mb-16">
          
          {/* Title */}
          <h1 className="text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-6">
            تمكين
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
            أول تطبيق مصرفي صوتي في المملكة العربية السعودية
            <br />
            تجربة مصرفية ثورية بالذكاء الاصطناعي
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Button 
              size="lg"
              onClick={() => navigate('/dashboard')}
              className="text-lg px-8 py-6 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Volume2 className="ml-2 h-5 w-5" />
              ابدأ التجربة الصوتية
              <ArrowRight className="mr-2 h-5 w-5" />
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => navigate('/login')}
              className="text-lg px-8 py-6 border-primary/30 hover:bg-primary/5"
            >
              الدخول إلى الحساب
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {features.map((feature, index) => (
            <Card key={index} className="border-primary/10 hover:border-primary/30 transition-all duration-300 hover:shadow-lg group">
              <CardContent className="p-6 text-center">
                <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto mb-4 group-hover:bg-primary/20 transition-colors">
                  <div className="text-primary">
                    {feature.icon}
                  </div>
                </div>
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Voice Demo Section */}
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 max-w-4xl mx-auto">
          <CardContent className="p-8 text-center">
            <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto mb-6">
              <Mic className="h-12 w-12 text-primary" />
            </div>
            <h2 className="text-3xl font-bold mb-4">جرب الأوامر الصوتية</h2>
            <p className="text-lg text-muted-foreground mb-6">
              قل "اعرض رصيدي" أو "أريد تحويل مبلغ" واتركنا نقوم بالباقي
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {[
                "اعرض رصيدي",
                "أريد تحويل مبلغ", 
                "اعرض المعاملات",
                "ما هو رصيدي الحالي؟"
              ].map((command, index) => (
                <span 
                  key={index}
                  className="bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium"
                >
                  "{command}"
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Footer */}
      <footer className="bg-card border-t border-border">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-muted-foreground">
            <p>&copy; 2024 تمكين. جميع الحقوق محفوظة.</p>
            <p className="text-sm mt-2">تطبيق مصرفي تجريبي مبني بتقنيات الذكاء الاصطناعي</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Welcome;