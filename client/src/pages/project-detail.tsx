// صفحة تفاصيل المشروع: تعرض كامل معلومات المشروع مع التبرع والتقييم
// تحتوي: صور، شريط التقدم، درجة الأولوية AI، التبرعات السابقة، وإضافة تقييم
import { useState } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Building2, Wrench, CheckCircle2, AlertCircle, MapPin, Sparkles,
  Loader2, Heart, Clock, Target, Users, DollarSign, Package
} from 'lucide-react';

interface ProjectDetailProps {
  params: { id: string };
}

export default function ProjectDetail({ params }: ProjectDetailProps) {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const projectId = parseInt(params.id);

  const [showDonateDialog, setShowDonateDialog] = useState(false);
  const [donationAmount, setDonationAmount] = useState('100');
  const [paymentMethod, setPaymentMethod] = useState('apple_pay');
  const [donationType, setDonationType] = useState<'financial' | 'in_kind'>('financial');
  const [contactPhone, setContactPhone] = useState('');
  const [inKindDetails, setInKindDetails] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.projects.getById(projectId),
    enabled: !isNaN(projectId),
  });

  const { data: feedbackData } = useQuery({
    queryKey: ['feedback', projectId],
    queryFn: () => api.feedback.getByProject(projectId),
    enabled: !isNaN(projectId),
  });

  const { data: donationsData } = useQuery({
    queryKey: ['project-donations', projectId],
    queryFn: () => api.donations.getByProject(projectId),
    enabled: !isNaN(projectId),
  });

  const project = data?.project || data;
  const feedback = feedbackData?.feedback || [];
  const donations = donationsData?.donations || [];

  const donateMutation = useMutation({
    mutationFn: (d: any) => api.donations.create(d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-donations', projectId] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowDonateDialog(false);
      toast({ title: lang === 'ar' ? 'تم التبرع بنجاح' : 'Donation Successful' });
    },
    onError: () => {
      toast({ title: lang === 'ar' ? 'حدث خطأ' : 'Error occurred', variant: 'destructive' });
    },
  });

  const handleConfirmDonate = () => {
    if (!project || !user) return;
    if (donationType === 'in_kind') {
      if (!contactPhone.trim()) {
        toast({ title: lang === 'ar' ? 'رقم التواصل مطلوب' : 'Contact phone required', variant: 'destructive' });
        return;
      }
      if (!inKindDetails.trim()) {
        toast({ title: lang === 'ar' ? 'نوع التبرع مطلوب' : 'Donation details required', variant: 'destructive' });
        return;
      }
      donateMutation.mutate({
        userId: user.id,
        projectId: project.id,
        amount: 0,
        type: 'in_kind',
        contactPhone: contactPhone.trim(),
        inKindDetails: inKindDetails.trim(),
        status: 'completed',
      });
    } else {
      donateMutation.mutate({
        userId: user.id,
        projectId: project.id,
        amount: parseFloat(donationAmount),
        type: 'financial',
        paymentMethod,
        status: 'completed',
      });
    }
  };

  const quickAmounts = ['50', '100', '500'];

  if (isLoading) {
    return (
      <MobileLayout>
        <Header title="" showBack />
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</p>
          </div>
        </div>
      </MobileLayout>
    );
  }

  if (!project) {
    return (
      <MobileLayout>
        <Header title="" showBack />
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">{lang === 'ar' ? 'المشروع غير موجود' : 'Project not found'}</p>
        </div>
      </MobileLayout>
    );
  }

  const remaining = (project.fundingGoal || 0) - (project.amountRaised || 0);
  const fundingPercent = project.fundingGoal ? Math.round((project.amountRaised / project.fundingGoal) * 100) : 0;

  const statusMap: Record<string, { label: string; labelEn: string; color: string }> = {
    pending: { label: 'معلق', labelEn: 'Pending', color: 'bg-yellow-500' },
    approved: { label: 'معتمد', labelEn: 'Approved', color: 'bg-blue-500' },
    in_progress: { label: 'قيد التنفيذ', labelEn: 'In Progress', color: 'bg-primary' },
    completed: { label: 'مكتمل', labelEn: 'Completed', color: 'bg-emerald-500' },
    rejected: { label: 'مرفوض', labelEn: 'Rejected', color: 'bg-destructive' },
  };

  const status = statusMap[project.status] || statusMap.pending;

  return (
    <MobileLayout>
      <Header title={lang === 'ar' ? 'تفاصيل المشروع' : 'Project Details'} showBack />

      <div className="space-y-0">
        <div className="relative h-56">
          <img
            src={(project.images && project.images[0]) || 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=800'}
            alt={lang === 'ar' ? project.title : project.titleEn}
            className="w-full h-full object-cover"
            data-testid="img-project-cover"
          />
          <div className="absolute top-3 right-3 flex gap-2">
            <Badge className={`${project.type === 'construction' ? 'bg-primary' : 'bg-amber-500'} text-white border-0 text-xs`}>
              {project.type === 'construction' ? (
                <><Building2 className="w-3 h-3 ml-1" />{lang === 'ar' ? 'بناء' : 'Construction'}</>
              ) : (
                <><Wrench className="w-3 h-3 ml-1" />{lang === 'ar' ? 'صيانة' : 'Maintenance'}</>
              )}
            </Badge>
            {project.isVerified && (
              <Badge className="badge-verified text-white border-0 text-xs">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                {t('verified')}
              </Badge>
            )}
          </div>
          <div className="absolute top-3 left-3">
            {project.aiPriorityScore >= 90 && (
              <Badge className="badge-urgent text-white border-0 text-xs">
                <AlertCircle className="w-3 h-3 mr-1" />
                {t('urgent')}
              </Badge>
            )}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background to-transparent" />
        </div>

        <div className="px-4 py-4 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Badge className={`${status.color} text-white text-xs`}>
                {lang === 'ar' ? status.label : status.labelEn}
              </Badge>
              <div className={`flex items-center gap-1 text-xs font-semibold ${
                project.aiPriorityScore >= 70 ? 'text-red-500' :
                project.aiPriorityScore >= 50 ? 'text-amber-500' :
                project.aiPriorityScore >= 30 ? 'text-blue-500' :
                'text-muted-foreground'
              }`}>
                <Sparkles className="w-3 h-3" />
                <span>{lang === 'ar' ? `أولوية AI: ${project.aiPriorityScore}` : `AI Priority: ${project.aiPriorityScore}`}</span>
              </div>
            </div>
            {project.aiPriorityExplanation && (
              <div className="flex items-start gap-2 bg-primary/5 border border-primary/20 rounded-xl p-3 mb-3">
                <Sparkles className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                <p className="text-xs text-foreground leading-relaxed">{project.aiPriorityExplanation}</p>
              </div>
            )}
            <h1 className="text-xl font-bold mb-1" data-testid="text-project-title">{lang === 'ar' ? project.title : (project.titleEn || project.title)}</h1>
            {project.location && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {project.location}
              </div>
            )}
          </div>

          <div className="bg-card rounded-2xl p-4 card-shadow space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{lang === 'ar' ? 'التمويل' : 'Funding'}</span>
              <span className="text-primary font-bold">{fundingPercent}%</span>
            </div>
            <Progress value={fundingPercent} className="h-2.5" />
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'الهدف' : 'Goal'}</p>
                <p className="font-bold text-sm" data-testid="text-funding-goal">{(project.fundingGoal || 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تم جمعه' : 'Raised'}</p>
                <p className="font-bold text-sm text-primary" data-testid="text-amount-raised">{(project.amountRaised || 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'المتبقي' : 'Remaining'}</p>
                <p className="font-bold text-sm text-amber-500" data-testid="text-amount-remaining">{Math.max(0, remaining).toLocaleString()}</p>
              </div>
            </div>
            <p className="text-xs text-center text-muted-foreground">{t('sar')}</p>
          </div>

          <div className="bg-card rounded-2xl p-4 card-shadow space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{lang === 'ar' ? 'تقدم المشروع' : 'Project Progress'}</span>
              <span className="text-2xl font-bold text-primary" data-testid="text-progress">{project.progress}%</span>
            </div>
            <div className="flex items-center gap-2">
              {[0, 25, 50, 75, 100].map((milestone) => (
                <div
                  key={milestone}
                  className={`flex-1 h-2.5 rounded-full ${
                    project.progress >= milestone ? 'bg-primary' : 'bg-muted'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="bg-card rounded-2xl p-4 card-shadow">
            <h3 className="font-semibold mb-2">{lang === 'ar' ? 'الوصف' : 'Description'}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {lang === 'ar' ? project.description : (project.descriptionEn || project.description)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card rounded-2xl p-4 card-shadow text-center">
              <Users className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'المتبرعين' : 'Donors'}</p>
              <p className="font-bold text-lg" data-testid="text-donors-count">{donations.length}</p>
            </div>
            <div className="bg-card rounded-2xl p-4 card-shadow text-center">
              <Heart className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'التقييمات' : 'Reviews'}</p>
              <p className="font-bold text-lg" data-testid="text-reviews-count">{feedback.length}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'تاريخ الإنشاء:' : 'Created:'} {new Date(project.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
          </div>

          {project.status !== 'completed' && user?.role !== 'admin' && (
            <Button
              className="w-full gradient-blue border-0 rounded-xl h-14 text-lg font-semibold"
              onClick={() => setShowDonateDialog(true)}
              data-testid="button-donate"
            >
              <Heart className="w-5 h-5 ml-2" />
              {t('donateNow')}
            </Button>
          )}
        </div>
      </div>

      <Dialog open={showDonateDialog} onOpenChange={setShowDonateDialog}>
        <DialogContent className="max-w-[400px] rounded-2xl top-[50%] translate-y-[-50%] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t('makeContribution')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-4">
            {/* معلومات المشروع */}
            <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
              <img
                src={(project.images && project.images[0]) || 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=100'}
                alt=""
                className="w-14 h-14 rounded-xl object-cover"
              />
              <div className="flex-1">
                <p className="font-semibold">{lang === 'ar' ? project.title : (project.titleEn || project.title)}</p>
                <p className="text-xs text-muted-foreground">{project.location || ''}</p>
              </div>
            </div>

            {/* نوع التبرع: مالي أو عيني */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setDonationType('financial')}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 font-semibold text-sm transition-colors ${
                  donationType === 'financial' ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
                }`}
                data-testid="tab-financial"
              >
                <Heart className="w-4 h-4" />
                {lang === 'ar' ? 'تبرع مالي' : 'Financial'}
              </button>
              <button
                onClick={() => setDonationType('in_kind')}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 font-semibold text-sm transition-colors ${
                  donationType === 'in_kind' ? 'border-amber-500 bg-amber-500/10 text-amber-600' : 'border-border text-muted-foreground'
                }`}
                data-testid="tab-in-kind"
              >
                <Package className="w-4 h-4" />
                {lang === 'ar' ? 'تبرع عيني' : 'In-Kind'}
              </button>
            </div>

            {/* محتوى التبرع المالي */}
            {donationType === 'financial' && (
              <>
                <div className="text-center space-y-4">
                  <p className="text-sm text-muted-foreground">{t('enterAmount')}</p>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-2xl font-bold text-muted-foreground">{t('sar')}</span>
                    <input
                      type="text"
                      value={donationAmount}
                      onChange={(e) => setDonationAmount(e.target.value)}
                      className="text-5xl font-bold w-32 text-center bg-transparent border-none outline-none"
                      data-testid="input-amount"
                    />
                  </div>
                  <div className="flex justify-center gap-2">
                    {quickAmounts.map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setDonationAmount(amount)}
                        className={`px-6 py-2 rounded-xl border-2 font-medium transition-colors ${
                          donationAmount === amount
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border text-muted-foreground'
                        }`}
                        data-testid={`amount-${amount}`}
                      >
                        {amount}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="font-medium">{t('paymentMethod')}</p>
                  {[
                    { id: 'apple_pay', label: 'Apple Pay', desc: 'Fast & Secure checkout' },
                    { id: 'mada', label: 'Mada', desc: 'Debit Card' },
                    { id: 'visa', label: 'Visa / Mastercard', desc: '**** 1234' },
                  ].map((method) => (
                    <button
                      key={method.id}
                      onClick={() => setPaymentMethod(method.id)}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-colors ${
                        paymentMethod === method.id ? 'border-primary bg-primary/5' : 'border-border'
                      }`}
                      data-testid={`payment-${method.id}`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                        <span className="text-lg">💳</span>
                      </div>
                      <div className="text-right flex-1">
                        <p className="font-medium">{method.label}</p>
                        <p className="text-xs text-muted-foreground">{method.desc}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 ${paymentMethod === method.id ? 'border-primary bg-primary' : 'border-border'}`}>
                        {paymentMethod === method.id && (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* محتوى التبرع العيني */}
            {donationType === 'in_kind' && (
              <div className="space-y-4">
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
                  <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                    {lang === 'ar'
                      ? 'أدخل رقم تواصلك ووصف ما يمكنك تقديمه. سيتواصل معك المشرف المسؤول عن المشروع لترتيب التسليم.'
                      : 'Enter your contact number and describe what you can offer. The project supervisor will contact you.'}
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="contact-phone">
                    {lang === 'ar' ? 'رقم التواصل *' : 'Contact Phone *'}
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: 0512345678' : 'e.g. 0512345678'}
                    className="w-full border border-border rounded-xl px-4 py-3 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30 transition"
                    data-testid="input-contact-phone"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="in-kind-details">
                    {lang === 'ar' ? 'نوع التبرع *' : 'Donation Type *'}
                  </label>
                  <textarea
                    id="in-kind-details"
                    value={inKindDetails}
                    onChange={(e) => setInKindDetails(e.target.value)}
                    placeholder={lang === 'ar' ? 'صف ما يمكنك تقديمه (مواد بناء، أجهزة، خدمات...)' : 'Describe what you can offer (materials, equipment, services...)'}
                    className="w-full border border-border rounded-xl px-4 py-3 text-sm bg-background outline-none focus:ring-2 focus:ring-primary/30 transition resize-none"
                    rows={3}
                    data-testid="input-in-kind-details"
                  />
                </div>
              </div>
            )}

            <Button
              className={`w-full border-0 rounded-xl h-14 text-lg font-semibold ${
                donationType === 'in_kind' ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'gradient-blue'
              }`}
              onClick={handleConfirmDonate}
              disabled={donateMutation.isPending}
              data-testid="button-confirm-donate"
            >
              {donateMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : donationType === 'in_kind' ? (
                <><Package className="w-5 h-5 ml-2" />{lang === 'ar' ? 'إرسال طلب التبرع العيني' : 'Send In-Kind Request'}</>
              ) : (
                <>{t('donate')} {t('sar')} {donationAmount}</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </MobileLayout>
  );
}
