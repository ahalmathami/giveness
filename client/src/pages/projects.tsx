// صفحة المشاريع: تعرض قائمة المشاريع مع خيارات الفلترة والبحث والتبرع
// تدعم: عرض قائمة أو خريطة، فلترة بالنوع والحالة، "بالقرب مني" باستخدام GPS
// تحتوي على نافذة التبرع المباشر من بطاقة المشروع
import { useState, Suspense, lazy } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Link } from 'wouter';
import { Search, MapPin, Sparkles, Filter, CheckCircle2, AlertCircle, Building2, Wrench, Map, List, Loader2, Navigation } from 'lucide-react';

const AbhaMap = lazy(() => import('@/components/map/abha-map').then(mod => ({ default: mod.AbhaMap })));

export default function ProjectsPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [showDonateDialog, setShowDonateDialog] = useState(false);
  const [donationAmount, setDonationAmount] = useState('100');
  const [paymentMethod, setPaymentMethod] = useState('apple_pay');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [nearMeActive, setNearMeActive] = useState(false);
  const [nearbyProjects, setNearbyProjects] = useState<any[] | null>(null);
  const [loadingNearby, setLoadingNearby] = useState(false);

  const { data, isLoading } = useQuery({ queryKey: ['projects'], queryFn: api.projects.getAll });
  const projects = data?.projects || [];

  const handleNearMe = () => {
    if (nearMeActive) {
      setNearMeActive(false);
      setNearbyProjects(null);
      return;
    }
    setLoadingNearby(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const result = await api.projects.getNearby(position.coords.latitude, position.coords.longitude);
          setNearbyProjects(result.projects || []);
          setNearMeActive(true);
        } catch {
          toast({ title: lang === 'ar' ? 'حدث خطأ في البحث' : 'Error searching nearby', variant: 'destructive' });
        } finally {
          setLoadingNearby(false);
        }
      },
      () => {
        toast({ title: lang === 'ar' ? 'يرجى تفعيل الموقع' : 'Please enable location', variant: 'destructive' });
        setLoadingNearby(false);
      }
    );
  };

  const donateMutation = useMutation({
    mutationFn: (data: any) => api.donations.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowDonateDialog(false);
      toast({ title: lang === 'ar' ? 'تم التبرع بنجاح' : 'Donation Successful' });
    },
    onError: () => {
      toast({ title: lang === 'ar' ? 'حدث خطأ' : 'Error occurred', variant: 'destructive' });
    }
  });

  const filters = [
    { id: 'all', label: lang === 'ar' ? 'الكل' : 'All', icon: Filter },
    { id: 'construction', label: lang === 'ar' ? 'بناء' : 'Construction', icon: Building2 },
    { id: 'maintenance', label: lang === 'ar' ? 'صيانة' : 'Maintenance', icon: Wrench },
    { id: 'verified', label: lang === 'ar' ? 'موثق' : 'Verified', icon: CheckCircle2 },
    { id: 'urgent', label: lang === 'ar' ? 'عاجل' : 'Urgent', icon: AlertCircle },
  ];

  const filteredProjects = projects.filter((project: any) => {
    const matchesSearch = 
      (project.title || '').includes(searchQuery) || 
      (project.titleEn || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project.location || '').includes(searchQuery);
    
    if (activeFilter === 'construction') return matchesSearch && project.type === 'construction';
    if (activeFilter === 'maintenance') return matchesSearch && project.type === 'maintenance';
    if (activeFilter === 'verified') return matchesSearch && project.isVerified;
    if (activeFilter === 'urgent') return matchesSearch && project.aiPriorityScore >= 90;
    
    return matchesSearch && project.status !== 'completed';
  });

  const quickAmounts = ['50', '100', '500'];

  const handleDonate = (project: any) => {
    setSelectedProject(project);
    setShowDonateDialog(true);
  };

  const handleConfirmDonate = () => {
    if (!selectedProject || !user) return;
    donateMutation.mutate({
      userId: user.id,
      projectId: selectedProject.id,
      amount: parseFloat(donationAmount),
      type: 'financial',
      paymentMethod,
      status: 'completed',
    });
  };

  if (isLoading) {
    return (
      <MobileLayout>
        <Header title={t('browseProjects')} showBack showNotification />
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
      <Header title={t('browseProjects')} showBack showNotification />
      
      <div className="px-4 py-4 space-y-4">
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder={t('searchByMosque')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 rounded-xl bg-card border-border pr-12 input-focus"
            data-testid="input-search"
          />
          <button className="absolute left-3 top-1/2 -translate-y-1/2 px-3 py-1 bg-primary text-white text-sm rounded-lg font-medium">
            {t('search')}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide flex-1">
            {filters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  activeFilter === filter.id
                    ? 'bg-primary text-white'
                    : 'bg-card border border-border text-muted-foreground'
                }`}
                data-testid={`filter-${filter.id}`}
              >
                <filter.icon className="w-3.5 h-3.5" />
                {filter.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1 mr-2">
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg ${viewMode === 'list' ? 'bg-primary text-white' : 'bg-card text-muted-foreground'}`}
              data-testid="view-list"
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`p-2 rounded-lg ${viewMode === 'map' ? 'bg-primary text-white' : 'bg-card text-muted-foreground'}`}
              data-testid="view-map"
            >
              <Map className="w-5 h-5" />
            </button>
          </div>
        </div>

        {viewMode === 'map' ? (
          <Suspense fallback={
            <div className="flex items-center justify-center h-80 bg-card rounded-2xl">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'جاري تحميل الخريطة...' : 'Loading map...'}</p>
              </div>
            </div>
          }>
            <AbhaMap />
          </Suspense>
        ) : (
          <>
            <div className="flex items-center justify-between text-sm">
              <p className="text-muted-foreground">
                {lang === 'ar' ? `عرض ${filteredProjects.length} مشاريع` : `Showing ${filteredProjects.length} projects`}
              </p>
              <button
                onClick={handleNearMe}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  nearMeActive ? 'bg-primary text-white' : 'bg-card border border-border text-muted-foreground'
                }`}
                disabled={loadingNearby}
                data-testid="button-near-me"
              >
                {loadingNearby ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                {lang === 'ar' ? 'قريب مني' : 'Near Me'}
              </button>
            </div>

            {(nearMeActive ? nearbyProjects || [] : filteredProjects).length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">{lang === 'ar' ? 'لا توجد مشاريع' : 'No projects found'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {(nearMeActive ? nearbyProjects || [] : filteredProjects).map((project: any) => (
                  <div 
                    key={project.id} 
                    className="bg-card rounded-2xl overflow-hidden card-shadow"
                    data-testid={`project-${project.id}`}
                  >
                    <Link href={`/projects/${project.id}`}>
                      <div className="relative h-44 cursor-pointer">
                        <img
                          src={(project.images && project.images[0]) || 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=800'}
                          alt={lang === 'ar' ? project.title : project.titleEn}
                          className="w-full h-full object-cover"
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
                      </div>
                    </Link>
                    <div className="p-4 space-y-3">
                      <Link href={`/projects/${project.id}`}>
                        <div className="cursor-pointer">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs">
                              <Sparkles className="w-3 h-3 text-primary flex-shrink-0" />
                              <span className={`font-semibold ${
                                project.aiPriorityScore >= 70 ? 'text-red-500' :
                                project.aiPriorityScore >= 50 ? 'text-amber-500' :
                                project.aiPriorityScore >= 30 ? 'text-blue-500' :
                                'text-muted-foreground'
                              }`}>
                                {lang === 'ar' ? `أولوية AI: ${project.aiPriorityScore}` : `AI Priority: ${project.aiPriorityScore}`}
                              </span>
                            </div>
                            {project.distance !== undefined && (
                              <span className="flex items-center gap-1 text-xs text-primary font-medium">
                                <MapPin className="w-3 h-3" />
                                {project.distance} {lang === 'ar' ? 'كم' : 'km'}
                              </span>
                            )}
                          </div>
                          {project.aiPriorityExplanation && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-1 flex items-center gap-1">
                              <span className="text-primary">✦</span>
                              {project.aiPriorityExplanation}
                            </p>
                          )}
                          <h3 className="font-bold text-lg mt-2">{lang === 'ar' ? project.title : (project.titleEn || project.title)}</h3>
                          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                            {lang === 'ar' ? project.description : (project.descriptionEn || project.description)}
                          </p>
                        </div>
                      </Link>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold">{project.progress}% {t('funded')}</span>
                        <span className="text-muted-foreground">
                          {(project.amountRaised || 0).toLocaleString()} / {(project.fundingGoal || 0).toLocaleString()} {t('sar')}
                        </span>
                      </div>
                      <Progress value={project.progress} className="h-2" />
                      <Button 
                        className="w-full gradient-blue border-0 rounded-xl h-11 font-semibold"
                        onClick={() => handleDonate(project)}
                        data-testid={`donate-${project.id}`}
                      >
                        {t('donateNow')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={showDonateDialog} onOpenChange={setShowDonateDialog}>
        <DialogContent className="mobile-container max-w-[400px] rounded-t-3xl">
          <DialogHeader>
            <DialogTitle>{t('makeContribution')}</DialogTitle>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-6 py-4">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
                <img
                  src={(selectedProject.images && selectedProject.images[0]) || 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=100'}
                  alt=""
                  className="w-14 h-14 rounded-xl object-cover"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold">{lang === 'ar' ? selectedProject.title : (selectedProject.titleEn || selectedProject.title)}</p>
                    <Badge className={`text-xs ${selectedProject.type === 'construction' ? 'bg-primary' : 'bg-amber-500'}`}>
                      {selectedProject.type === 'construction' ? (lang === 'ar' ? 'بناء' : 'Build') : (lang === 'ar' ? 'صيانة' : 'Fix')}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{selectedProject.location || ''}</p>
                </div>
              </div>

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
                      paymentMethod === method.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border'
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
                    <div className={`w-5 h-5 rounded-full border-2 ${
                      paymentMethod === method.id ? 'border-primary bg-primary' : 'border-border'
                    }`}>
                      {paymentMethod === method.id && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full" />
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              <Button 
                className="w-full gradient-blue border-0 rounded-xl h-14 text-lg font-semibold"
                onClick={handleConfirmDonate}
                disabled={donateMutation.isPending}
                data-testid="button-confirm-donate"
              >
                {donateMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>{t('donate')} {t('sar')} {donationAmount}</>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MobileLayout>
  );
}
