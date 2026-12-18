// صفحة تبرعاتي: تعرض تاريخ التبرعات الكاملة للمستخدم
// تُميّز بين التبرعات المالية والعينية مع إجمالي المساهمات
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Badge } from '@/components/ui/badge';
import { Heart, Package, Clock, CheckCircle2, Loader2 } from 'lucide-react';

export default function DonationsPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['donations', user?.id],
    queryFn: () => api.donations.getByUser(user?.id || ''),
    enabled: !!user?.id,
  });
  const donations = data?.donations || [];

  const totalAmount = donations
    .filter((d: any) => d.type === 'financial')
    .reduce((sum: number, d: any) => sum + d.amount, 0);

  if (isLoading) {
    return (
      <MobileLayout>
        <Header title={t('myDonations')} showBack />
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</p>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <Header title={t('myDonations')} showBack />
      
      <div className="px-4 py-6 space-y-6">
        <div className="bg-gradient-to-br from-primary to-primary/80 rounded-3xl p-6 text-white">
          <p className="text-sm opacity-80 mb-1">{t('totalContribution')}</p>
          <p className="text-4xl font-bold">{totalAmount.toLocaleString()} {t('sar')}</p>
          <p className="text-sm opacity-80 mt-2">{donations.length} {lang === 'ar' ? 'تبرعات' : 'donations'}</p>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg">{lang === 'ar' ? 'سجل التبرعات' : 'Donation History'}</h3>
          
          {donations.length === 0 ? (
            <div className="text-center py-12">
              <Heart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">{lang === 'ar' ? 'لا توجد تبرعات بعد' : 'No donations yet'}</p>
            </div>
          ) : (
            donations.map((donation: any) => (
              <div 
                key={donation.id}
                className="bg-card rounded-2xl p-4 card-shadow flex items-center gap-4"
                data-testid={`donation-${donation.id}`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  donation.type === 'financial' ? 'bg-primary/10' : 'bg-amber-500/10'
                }`}>
                  {donation.type === 'financial' ? (
                    <Heart className="w-6 h-6 text-primary" />
                  ) : (
                    <Package className="w-6 h-6 text-amber-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold truncate">
                    {lang === 'ar' ? `مشروع #${donation.projectId}` : `Project #${donation.projectId}`}
                  </h4>
                  {donation.type === 'in_kind' && donation.inKindDetails && (
                    <p className="text-xs text-amber-600 mt-0.5 truncate">{donation.inKindDetails}</p>
                  )}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(donation.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
                  </div>
                </div>
                <div className="text-left">
                  {donation.type === 'financial' ? (
                    <p className="font-bold text-lg">{donation.amount} {t('sar')}</p>
                  ) : (
                    <Badge variant="outline" className="text-amber-500 border-amber-500 text-xs">
                      {lang === 'ar' ? 'عيني' : 'In-Kind'}
                    </Badge>
                  )}
                  <div className="flex items-center justify-end gap-1 text-emerald-500 text-xs mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{t('complete')}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
