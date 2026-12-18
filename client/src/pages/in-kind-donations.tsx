// صفحة التبرعات العينية للمشرف: تعرض جميع التبرعات غير النقدية المرتبطة بمشاريعه
// يرى المشرف: اسم المتبرع، رقم التواصل، نوع التبرع المقدَّم، اسم المشروع، التاريخ
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Package, User, Phone, Calendar, Building2, Loader2 } from 'lucide-react';

export default function InKindDonationsPage() {
  const { lang } = useI18n();
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['in-kind-donations', user?.id],
    queryFn: () => api.donations.getInKindBySupervisor(user?.id || ''),
    enabled: !!user?.id,
  });

  const donations = data?.donations || [];

  if (isLoading) {
    return (
      <MobileLayout>
        <Header title={lang === 'ar' ? 'التبرعات العينية' : 'In-Kind Donations'} showBack />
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
      <Header title={lang === 'ar' ? 'التبرعات العينية' : 'In-Kind Donations'} showBack />

      <div className="px-4 py-6 space-y-5">
        {/* بطاقة الإجمالي */}
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-3xl p-5 text-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm opacity-80">{lang === 'ar' ? 'إجمالي التبرعات العينية' : 'Total In-Kind Donations'}</p>
              <p className="text-3xl font-bold">{donations.length}</p>
            </div>
          </div>
          <p className="text-xs opacity-75 mt-1">
            {lang === 'ar' ? 'تواصل مع المتبرعين لترتيب الاستلام' : 'Contact donors to arrange pickup'}
          </p>
        </div>

        {/* قائمة التبرعات */}
        <div className="space-y-3">
          <h3 className="font-bold text-base">
            {lang === 'ar' ? 'قائمة التبرعات' : 'Donations List'}
          </h3>

          {donations.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
                <Package className="w-10 h-10 text-amber-500" />
              </div>
              <p className="font-semibold text-foreground mb-1">
                {lang === 'ar' ? 'لا توجد تبرعات عينية' : 'No In-Kind Donations Yet'}
              </p>
              <p className="text-sm text-muted-foreground">
                {lang === 'ar' ? 'ستظهر هنا التبرعات العينية المرتبطة بمشاريعك' : 'In-kind donations for your projects will appear here'}
              </p>
            </div>
          ) : (
            donations.map((donation: any) => (
              <div
                key={donation.id}
                className="bg-card rounded-2xl p-4 card-shadow space-y-3"
                data-testid={`in-kind-donation-${donation.id}`}
              >
                {/* اسم المتبرع ونوع التبرع */}
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="font-semibold text-sm" data-testid={`donor-name-${donation.id}`}>
                        {donation.donorName}
                      </span>
                    </div>
                    {donation.inKindDetails && (
                      <p className="text-sm text-foreground mt-1 leading-relaxed" data-testid={`in-kind-details-${donation.id}`}>
                        {donation.inKindDetails}
                      </p>
                    )}
                  </div>
                </div>

                {/* رقم التواصل */}
                {donation.contactPhone && (
                  <div className="flex items-center gap-2 bg-primary/5 rounded-xl px-3 py-2">
                    <Phone className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-sm font-medium text-primary" data-testid={`contact-phone-${donation.id}`}>
                      {donation.contactPhone}
                    </span>
                  </div>
                )}

                {/* المشروع والتاريخ */}
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[160px]" data-testid={`project-title-${donation.id}`}>
                      {donation.projectTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(donation.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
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
