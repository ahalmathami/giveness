// لوحة تحكم المتبرع: الصفحة الرئيسية للمستخدم العادي
// تعرض: إحصائيات التبرعات الشخصية، المشاريع النشطة، وإمكانية طلب الترقية إلى مشرف
import { useState } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Building2, ChevronLeft, ChevronRight, FileText, Heart, Users, Ruler, ArrowUpCircle, Loader2, Clock, CheckCircle2, Headphones, MessageCircle } from 'lucide-react';

export default function UserDashboard() {
  const { user } = useAuth();
  const { t, lang, dir } = useI18n();
  const queryClient = useQueryClient();

  const ChevronIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const firstName = user?.firstName || '';

  const [showPromotionDialog, setShowPromotionDialog] = useState(false);
  const [reason, setReason] = useState('');

  const { data: statsData } = useQuery({
    queryKey: ['user-donation-stats', user?.id],
    queryFn: async () => {
      const res = await api.donations.getUserStats(user!.id);
      return res.stats as { totalAmount: number; mosquesHelped: number; totalDonations: number; lastDonationDate: string | null };
    },
    enabled: !!user?.id,
  });

  const { data: promotionData } = useQuery({
    queryKey: ['promotion-request', user?.id],
    queryFn: async () => {
      const res = await api.promotionRequests.getByUser(user!.id);
      return res.request as { id: number; status: string; reason: string | null } | null;
    },
    enabled: !!user?.id,
  });

  const promotionMutation = useMutation({
    mutationFn: (data: { userId: string; reason: string }) => api.promotionRequests.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promotion-request', user?.id] });
      setShowPromotionDialog(false);
      setReason('');
    },
  });

  const stats = statsData || { totalAmount: 0, mosquesHelped: 0, totalDonations: 0, lastDonationDate: null };

  const formatTimeAgo = (dateStr: string | null) => {
    if (!dateStr) return lang === 'ar' ? 'لا يوجد تبرعات بعد' : 'No donations yet';
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return lang === 'ar' ? 'اليوم' : 'Today';
    if (days === 1) return lang === 'ar' ? 'أمس' : 'Yesterday';
    return lang === 'ar' ? `منذ ${days} أيام` : `${days} days ago`;
  };

  const estimatedWorshippers = stats.mosquesHelped * 150;

  const handlePromotionClick = () => {
    setShowPromotionDialog(true);
  };

  const handleSubmitPromotion = () => {
    if (user) {
      promotionMutation.mutate({ userId: user.id, reason });
    }
  };

  return (
    <MobileLayout>
      <Header title={t('appName')} showNotification showLanguage />
      
      <div className="px-4 py-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white font-bold text-xl">
            {firstName.charAt(0) || 'م'}
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{t('welcomeBack')},</p>
            <h2 className="text-xl font-bold">{lang === 'ar' ? 'سلام' : 'Salaam'}, {firstName}</h2>
          </div>
        </div>

        <div className="bg-card rounded-3xl p-5 card-shadow">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                {lang === 'ar' ? 'إجمالي التبرعات' : 'Total Contribution'}
              </p>
              <p className="text-3xl font-bold" data-testid="text-total-contribution">
                {stats.totalAmount.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-SA')} <span className="text-lg">{lang === 'ar' ? 'ر.س' : 'SAR'}</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl gradient-blue flex items-center justify-center">
              <Heart className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-4">
            <p className="text-xs text-muted-foreground">
              {lang === 'ar' ? 'آخر تبرع: ' : 'Last donation: '}{formatTimeAgo(stats.lastDonationDate)}
            </p>
            <Link href="/projects">
              <Button size="sm" className="gradient-blue border-0 rounded-xl h-9 px-4 text-sm" data-testid="button-donate-again">
                {lang === 'ar' ? 'تبرع مجدداً' : 'Donate Again'} <ChevronIcon className="w-4 h-4 mr-1" />
              </Button>
            </Link>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold mb-4">
            {lang === 'ar' ? 'أثرك' : 'Your Impact'}
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-card rounded-2xl p-4 text-center card-shadow" data-testid="impact-mosques">
              <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center mx-auto mb-3">
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-bold">{stats.mosquesHelped}</p>
              <p className="text-xs text-muted-foreground mt-1">{lang === 'ar' ? 'مساجد' : 'Mosques Helped'}</p>
            </div>
            <div className="bg-card rounded-2xl p-4 text-center card-shadow" data-testid="impact-worshippers">
              <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center mx-auto mb-3">
                <Users className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-2xl font-bold">{estimatedWorshippers}</p>
              <p className="text-xs text-muted-foreground mt-1">{lang === 'ar' ? 'مصلّي' : 'Worshippers'}</p>
            </div>
            <div className="bg-card rounded-2xl p-4 text-center card-shadow" data-testid="impact-donations">
              <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center mx-auto mb-3">
                <Ruler className="w-5 h-5 text-orange-600" />
              </div>
              <p className="text-2xl font-bold">{stats.totalDonations}</p>
              <p className="text-xs text-muted-foreground mt-1">{lang === 'ar' ? 'تبرعات' : 'Donations'}</p>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold mb-4">
            {lang === 'ar' ? 'الإجراءات السريعة' : 'Quick Actions'}
          </h3>
          <div className="grid grid-cols-4 gap-3">
            <Link href="/projects">
              <div className="bg-card rounded-2xl p-3 text-center card-shadow cursor-pointer hover:bg-card/80 transition-colors">
                <Building2 className="w-7 h-7 text-primary mx-auto mb-2" />
                <p className="text-xs font-medium">{lang === 'ar' ? 'المشاريع' : 'Projects'}</p>
              </div>
            </Link>
            <Link href="/donations">
              <div className="bg-card rounded-2xl p-3 text-center card-shadow cursor-pointer hover:bg-card/80 transition-colors">
                <Heart className="w-7 h-7 text-primary mx-auto mb-2" />
                <p className="text-xs font-medium">{lang === 'ar' ? 'التبرعات' : 'Donations'}</p>
              </div>
            </Link>
            <Link href="/report">
              <div className="bg-card rounded-2xl p-3 text-center card-shadow cursor-pointer hover:bg-card/80 transition-colors">
                <FileText className="w-7 h-7 text-primary mx-auto mb-2" />
                <p className="text-xs font-medium">{lang === 'ar' ? 'بلاغ' : 'Report'}</p>
              </div>
            </Link>
            <div
              onClick={handlePromotionClick}
              className="bg-card rounded-2xl p-3 text-center card-shadow cursor-pointer hover:bg-card/80 transition-colors relative"
              data-testid="button-promotion-request"
            >
              {promotionData?.status === 'pending' ? (
                <>
                  <Clock className="w-7 h-7 text-amber-500 mx-auto mb-2" />
                  <p className="text-xs font-medium text-amber-600">{lang === 'ar' ? 'قيد المراجعة' : 'Pending'}</p>
                </>
              ) : (
                <>
                  <ArrowUpCircle className="w-7 h-7 text-primary mx-auto mb-2" />
                  <p className="text-xs font-medium">{lang === 'ar' ? 'طلب ترقية' : 'Promote'}</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* قسم التواصل والدعم */}
        <div className="space-y-3">
          <h2 className="text-lg font-bold">{lang === 'ar' ? 'التواصل والدعم' : 'Communication & Support'}</h2>
          <button
            className="w-full flex items-center gap-4 bg-card rounded-2xl p-4 card-shadow text-right"
            onClick={() => {
              const chatBtn = document.querySelector('[data-testid="button-chatbot"]') as HTMLButtonElement;
              if (chatBtn) chatBtn.click();
            }}
            data-testid="button-support-chat"
          >
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Headphones className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm">{lang === 'ar' ? 'الدعم والمساعدة' : 'Support & Help'}</p>
              <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تواصل مع فريق الدعم للمساعدة' : 'Contact support team for help'}</p>
            </div>
            <MessageCircle className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      <Dialog open={showPromotionDialog} onOpenChange={setShowPromotionDialog}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center">
              {lang === 'ar' ? 'طلب ترقية إلى مشرف' : 'Request Promotion to Supervisor'}
            </DialogTitle>
          </DialogHeader>

          {promotionData?.status === 'pending' ? (
            <div className="text-center py-4 space-y-3">
              <Clock className="w-12 h-12 text-amber-500 mx-auto" />
              <p className="text-sm text-muted-foreground">
                {lang === 'ar' ? 'طلبك قيد المراجعة من الإدارة. سيتم إشعارك عند الرد.' : 'Your request is under review. You will be notified when a decision is made.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                {lang === 'ar' 
                  ? 'يمكنك تقديم طلب ترقية لتصبح مشرفاً على مشاريع صيانة وبناء المساجد'
                  : 'You can request a promotion to become a supervisor for mosque construction and maintenance projects'}
              </p>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {lang === 'ar' ? 'سبب الطلب (اختياري)' : 'Reason (optional)'}
                </label>
                <Textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={lang === 'ar' ? 'اكتب سبب طلبك للترقية...' : 'Write your reason for the promotion request...'}
                  className="rounded-xl resize-none"
                  rows={3}
                  data-testid="input-promotion-reason"
                />
              </div>

              {promotionMutation.isError && (
                <p className="text-sm text-destructive text-center">
                  {(promotionMutation.error as any)?.message || (lang === 'ar' ? 'حدث خطأ' : 'An error occurred')}
                </p>
              )}

              <Button
                onClick={handleSubmitPromotion}
                disabled={promotionMutation.isPending}
                className="w-full gradient-blue border-0 rounded-xl h-11"
                data-testid="button-submit-promotion"
              >
                {promotionMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <ArrowUpCircle className="w-4 h-4 mr-2" />
                    {lang === 'ar' ? 'تقديم الطلب' : 'Submit Request'}
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MobileLayout>
  );
}
