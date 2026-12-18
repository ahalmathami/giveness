// صفحة مراجعة البلاغات للمدير: عرض جميع البلاغات مع إمكانية القبول أو الرفض
// عند القبول: يُنشئ المشروع مع تحليل الأولوية بـ Gemini AI وتعيين مشرف
// عند الرفض: يُرسل إشعاراً للمستخدم مع سبب الرفض
import { useState, useEffect } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { useI18n } from '@/lib/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Filter, Clock, X, CheckCircle2, Wrench, Building2, MoreVertical, User, Loader2, MapPin, FileText, ChevronLeft, ChevronRight, AlertTriangle, Calendar, BarChart3 } from 'lucide-react';

export default function AdminReportsPage() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [selectedSupervisor, setSelectedSupervisor] = useState<string>('');
  const [fundingGoal, setFundingGoal] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: reportsData, isLoading: reportsLoading } = useQuery({ queryKey: ['reports'], queryFn: api.reports.getAll });
  const { data: supervisorsData } = useQuery({ queryKey: ['supervisors'], queryFn: () => api.users.getAll('supervisor') });

  const { data: submitterStats, isLoading: statsLoading } = useQuery({
    queryKey: ['user-report-stats', selectedReport?.userId],
    queryFn: () => api.users.getReportStats(selectedReport.userId),
    enabled: !!selectedReport?.userId,
  });

  const reports = reportsData?.reports || [];
  const supervisors = (supervisorsData?.users || []).map((u: any) => ({
    id: u.id,
    name: `${u.firstName} ${u.secondName} ${u.thirdName}`,
    role: u.supervisorType || (lang === 'ar' ? 'مشرف' : 'Supervisor'),
  }));

  const filteredReports = searchQuery
    ? reports.filter((r: any) =>
        r.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.mosqueName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.location?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(r.id).includes(searchQuery)
      )
    : reports;

  const pendingReports = filteredReports.filter((r: any) => r.status === 'pending');
  const approvedReports = filteredReports.filter((r: any) => r.status === 'approved');
  const rejectedReports = filteredReports.filter((r: any) => r.status === 'rejected');

  const openReview = (report: any) => {
    setSelectedReport(report);
    setShowReviewDialog(true);
    setShowRejectForm(false);
    setRejectionReason('');
    setFundingGoal(report.estimatedCost ? String(report.estimatedCost) : '');
    setSelectedSupervisor('');
    setCurrentImageIndex(0);
  };

  const closeReview = () => {
    setShowReviewDialog(false);
    setSelectedReport(null);
    setShowRejectForm(false);
    setRejectionReason('');
    setFundingGoal('');
    setSelectedSupervisor('');
  };

  const approveMutation = useMutation({
    mutationFn: async (report: any) => {
      const cost = parseFloat(fundingGoal) || 50000;

      let aiScore = report.aiPriorityScore || 50;
      let aiExplanation: string | undefined;
      try {
        const aiResult = await api.ai.getPriorityScore({
          type: report.type,
          issueType: report.issueType,
          description: report.description,
          location: report.location,
          createdAt: report.createdAt,
          estimatedCost: cost,
          images: report.images || [],
        });
        aiScore = aiResult.score;
        aiExplanation = aiResult.explanation;
      } catch {
        // keep existing score on failure
      }

      await api.reports.updateStatus(report.id, 'approved');
      await api.projects.create({
        reportId: report.id,
        supervisorId: selectedSupervisor || null,
        title: report.title || report.mosqueName,
        titleEn: report.titleEn,
        description: report.description,
        descriptionEn: report.descriptionEn,
        type: report.type,
        location: report.location,
        latitude: report.latitude,
        longitude: report.longitude,
        images: report.images,
        fundingGoal: cost,
        amountRaised: 0,
        status: 'approved',
        aiPriorityScore: aiScore,
        aiPriorityExplanation: aiExplanation,
        progress: 0,
        isVerified: false,
      });
      if (report.userId) {
        await api.notifications.create({
          userId: report.userId,
          title: "تم قبول بلاغك",
          titleEn: "Your Report Was Approved",
          message: `تم قبول بلاغك "${report.title || report.mosqueName}" وتم إنشاء مشروع جديد. شكراً لمساهمتك في خدمة المساجد.`,
          messageEn: `Your report "${report.titleEn || report.title || report.mosqueName}" has been approved and a new project has been created. Thank you for your contribution.`,
          type: "report_approved",
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      closeReview();
      toast({ title: lang === 'ar' ? 'تمت الموافقة على البلاغ وإنشاء المشروع' : 'Report approved and project created' });
    },
    onError: () => {
      toast({ title: lang === 'ar' ? 'حدث خطأ' : 'An error occurred', variant: 'destructive' });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (report: any) => {
      await api.reports.updateStatus(report.id, 'rejected', rejectionReason);
      if (report.userId) {
        await api.notifications.create({
          userId: report.userId,
          title: "تم رفض بلاغك",
          titleEn: "Your Report Was Rejected",
          message: `تم رفض بلاغك "${report.title || report.mosqueName}". السبب: ${rejectionReason}`,
          messageEn: `Your report "${report.titleEn || report.title || report.mosqueName}" has been rejected. Reason: ${rejectionReason}`,
          type: "report_rejected",
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      closeReview();
      toast({ title: lang === 'ar' ? 'تم رفض البلاغ' : 'Report rejected' });
    },
    onError: () => {
      toast({ title: lang === 'ar' ? 'حدث خطأ' : 'An error occurred', variant: 'destructive' });
    },
  });

  const handleApprove = () => {
    if (!fundingGoal || parseFloat(fundingGoal) <= 0) {
      toast({ title: lang === 'ar' ? 'يرجى تحديد تكلفة المشروع' : 'Please set a funding goal', variant: 'destructive' });
      return;
    }
    if (!selectedSupervisor) {
      toast({ title: lang === 'ar' ? 'يرجى تعيين مشرف للمشروع' : 'Please assign a supervisor', variant: 'destructive' });
      return;
    }
    approveMutation.mutate(selectedReport);
  };

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      toast({ title: lang === 'ar' ? 'يرجى كتابة سبب الرفض' : 'Please write a rejection reason', variant: 'destructive' });
      return;
    }
    rejectMutation.mutate(selectedReport);
  };

  const renderReportCard = (report: any) => {
    const hasImages = report.images && report.images.length > 0;
    return (
      <div key={report.id} className="bg-card rounded-2xl overflow-hidden card-shadow" data-testid={`report-${report.id}`}>
        <div className="relative h-32">
          <img
            src={hasImages ? report.images[0] : 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=400'}
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 right-3 flex gap-2">
            <Badge className={report.type === 'maintenance' ? 'bg-amber-500' : 'bg-primary'}>
              {report.type === 'maintenance' ? (
                <><Wrench className="w-3 h-3 ml-1" />{t('maintenance')}</>
              ) : (
                <><Building2 className="w-3 h-3 ml-1" />{t('newConstruction')}</>
              )}
            </Badge>
          </div>
          {hasImages && (
            <div className="absolute top-3 left-3">
              <Badge variant="secondary" className="bg-black/50 text-white border-0">
                {report.images.length} {lang === 'ar' ? 'صور' : 'photos'}
              </Badge>
            </div>
          )}
          <div className="absolute bottom-3 right-3 flex items-center gap-1 text-white text-xs bg-black/50 rounded-full px-2 py-1">
            <Clock className="w-3 h-3" />
            <span>{new Date(report.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
          </div>
        </div>
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm">{lang === 'ar' ? report.title : (report.titleEn || report.title)}</h3>
            <span className="text-xs text-muted-foreground">#{report.id}</span>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2">{report.description}</p>
          {report.location && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              <span className="line-clamp-1">{report.location}</span>
            </div>
          )}
          {report.status === 'pending' && (
            <Button
              className="w-full gradient-blue border-0 rounded-xl h-10 text-sm mt-2"
              onClick={() => openReview(report)}
              data-testid={`review-${report.id}`}
            >
              {t('reviewRequest')}
            </Button>
          )}
          {report.status === 'rejected' && report.adminNotes && (
            <div className="bg-destructive/10 text-destructive rounded-lg p-2 text-xs">
              <span className="font-medium">{lang === 'ar' ? 'سبب الرفض: ' : 'Reason: '}</span>
              {report.adminNotes}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (reportsLoading) {
    return (
      <MobileLayout>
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
      <div className="px-4 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">{t('projectApprovals')}</h1>
          <button className="text-muted-foreground">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            placeholder={lang === 'ar' ? 'بحث بـ ID، اسم المسجد، أو الموقع' : 'Search by ID, mosque name, or location'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-12 rounded-xl bg-card border border-border pr-12 pl-4 text-sm"
            data-testid="input-search"
          />
        </div>

        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full grid-cols-3 h-11 rounded-xl">
            <TabsTrigger value="pending" className="rounded-lg text-xs">{t('pending')} ({pendingReports.length})</TabsTrigger>
            <TabsTrigger value="approved" className="rounded-lg text-xs">{t('approved')} ({approvedReports.length})</TabsTrigger>
            <TabsTrigger value="rejected" className="rounded-lg text-xs">{t('rejected')} ({rejectedReports.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {pendingReports.length} {t('requestsPending')}
              </p>
            </div>
            {pendingReports.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                <p className="text-muted-foreground">{lang === 'ar' ? 'لا توجد طلبات معلقة' : 'No pending requests'}</p>
              </div>
            ) : (
              pendingReports.map(renderReportCard)
            )}
          </TabsContent>

          <TabsContent value="approved" className="mt-4 space-y-4">
            {approvedReports.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                <p className="text-muted-foreground">{lang === 'ar' ? 'لا توجد طلبات معتمدة حالياً' : 'No approved requests yet'}</p>
              </div>
            ) : (
              approvedReports.map(renderReportCard)
            )}
          </TabsContent>

          <TabsContent value="rejected" className="mt-4 space-y-4">
            {rejectedReports.length === 0 ? (
              <div className="text-center py-12">
                <X className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">{lang === 'ar' ? 'لا توجد طلبات مرفوضة' : 'No rejected requests'}</p>
              </div>
            ) : (
              rejectedReports.map(renderReportCard)
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={showReviewDialog} onOpenChange={(open) => { if (!open) closeReview(); }}>
        <DialogContent className="max-w-[400px] w-[95vw] max-h-[85vh] overflow-y-auto rounded-2xl p-0">
          {selectedReport && (
            <div className="space-y-0">
              {/* Report Images */}
              <div className="relative h-48 bg-muted">
                {selectedReport.images && selectedReport.images.length > 0 ? (
                  <>
                    <img
                      src={selectedReport.images[currentImageIndex]}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    {selectedReport.images.length > 1 && (
                      <>
                        <button
                          onClick={() => setCurrentImageIndex((prev: number) => (prev > 0 ? prev - 1 : selectedReport.images.length - 1))}
                          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center"
                          data-testid="prev-image"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setCurrentImageIndex((prev: number) => (prev < selectedReport.images.length - 1 ? prev + 1 : 0))}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center"
                          data-testid="next-image"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {selectedReport.images.map((_: any, idx: number) => (
                            <div
                              key={idx}
                              className={`w-2 h-2 rounded-full ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                    <div className="absolute top-3 left-3">
                      <Badge variant="secondary" className="bg-black/50 text-white border-0 text-xs">
                        {currentImageIndex + 1}/{selectedReport.images.length}
                      </Badge>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <FileText className="w-12 h-12 text-muted-foreground" />
                  </div>
                )}
                <div className="absolute top-3 right-3">
                  <Badge className={selectedReport.type === 'maintenance' ? 'bg-amber-500' : 'bg-primary'}>
                    {selectedReport.type === 'maintenance' ? t('maintenance') : t('newConstruction')}
                  </Badge>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Report Details */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">{lang === 'ar' ? selectedReport.title : (selectedReport.titleEn || selectedReport.title)}</h2>
                    <span className="text-sm text-muted-foreground">#{selectedReport.id}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{selectedReport.description}</p>

                  <div className="grid grid-cols-2 gap-3">
                    {selectedReport.mosqueName && (
                      <div className="bg-muted/50 rounded-xl p-3">
                        <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'المسجد' : 'Mosque'}</p>
                        <p className="text-sm font-medium">{selectedReport.mosqueName}</p>
                      </div>
                    )}
                    {selectedReport.location && (
                      <div className="bg-muted/50 rounded-xl p-3">
                        <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'الموقع' : 'Location'}</p>
                        <p className="text-sm font-medium line-clamp-1">{selectedReport.location}</p>
                      </div>
                    )}
                    <div className="bg-muted/50 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'التاريخ' : 'Date'}</p>
                      <p className="text-sm font-medium">{new Date(selectedReport.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</p>
                    </div>
                    <div className="bg-muted/50 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'النوع' : 'Type'}</p>
                      <p className="text-sm font-medium">{selectedReport.type === 'maintenance' ? t('maintenance') : t('newConstruction')}</p>
                    </div>
                  </div>
                </div>

                {/* Submitter Stats */}
                <div className="space-y-3">
                  <h3 className="text-base font-semibold flex items-center gap-2">
                    <User className="w-4 h-4 text-primary" />
                    {lang === 'ar' ? 'معلومات مقدم البلاغ' : 'Submitter Information'}
                  </h3>
                  {statsLoading ? (
                    <div className="flex justify-center py-3">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    </div>
                  ) : submitterStats ? (
                    <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <User className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-semibold">{submitterStats.name}</p>
                          <p className="text-xs text-muted-foreground">{submitterStats.nationalId}</p>
                          {submitterStats.phone && (
                            <p className="text-xs text-primary font-medium" data-testid="text-submitter-phone">{submitterStats.phone}</p>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="text-center bg-card rounded-lg p-2">
                          <p className="text-lg font-bold text-primary">{submitterStats.totalReports}</p>
                          <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'بلاغات' : 'Reports'}</p>
                        </div>
                        <div className="text-center bg-card rounded-lg p-2">
                          <p className="text-lg font-bold text-emerald-600">{submitterStats.totalDonations}</p>
                          <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'تبرعات' : 'Donations'}</p>
                        </div>
                        <div className="text-center bg-card rounded-lg p-2">
                          <p className="text-lg font-bold text-blue-600">{submitterStats.totalDonationAmount.toLocaleString()}</p>
                          <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'ر.س' : 'SAR'}</p>
                        </div>
                      </div>
                      {submitterStats.joinDate && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'تاريخ التسجيل: ' : 'Joined: '}{new Date(submitterStats.joinDate).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                {/* Actions - only for pending */}
                {selectedReport.status === 'pending' && !showRejectForm && (
                  <div className="space-y-4">
                    {/* Funding Goal */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">{lang === 'ar' ? 'تكلفة المشروع (ر.س)' : 'Project Cost (SAR)'}</label>
                      <Input
                        type="number"
                        placeholder={lang === 'ar' ? 'أدخل التكلفة المتوقعة' : 'Enter estimated cost'}
                        value={fundingGoal}
                        onChange={(e) => setFundingGoal(e.target.value)}
                        className="h-12 rounded-xl"
                        data-testid="input-funding-goal"
                      />
                      {selectedReport.estimatedCost && (
                        <p className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-3 py-2" data-testid="text-estimated-cost-hint">
                          {lang === 'ar'
                            ? `تقدير مقدم البلاغ: ${selectedReport.estimatedCost.toLocaleString()} ر.س — يمكنك تعديله`
                            : `Submitter's estimate: ${selectedReport.estimatedCost.toLocaleString()} SAR — you can modify it`}
                        </p>
                      )}
                    </div>

                    {/* Supervisor Selection */}
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">{t('assignSupervisor')}</label>
                      {supervisors.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'لا يوجد مشرفين متاحين' : 'No supervisors available'}</p>
                      ) : (
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {supervisors.map((sup: any) => (
                            <div
                              key={sup.id}
                              className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${selectedSupervisor === sup.id ? 'bg-primary/10 border-2 border-primary' : 'bg-muted border-2 border-transparent hover:bg-muted/80'}`}
                              onClick={() => setSelectedSupervisor(sup.id)}
                              data-testid={`supervisor-${sup.id}`}
                            >
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                                <User className="w-4 h-4 text-primary" />
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-sm">{sup.name}</p>
                                <p className="text-xs text-muted-foreground">{sup.role}</p>
                              </div>
                              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedSupervisor === sup.id ? 'border-primary bg-primary' : 'border-muted-foreground'}`}>
                                {selectedSupervisor === sup.id && <CheckCircle2 className="w-3 h-3 text-white" />}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-2">
                      <Button
                        variant="outline"
                        className="flex-1 h-12 rounded-xl text-destructive border-destructive hover:bg-destructive/10"
                        onClick={() => setShowRejectForm(true)}
                        data-testid="button-show-reject"
                      >
                        <X className="w-4 h-4 ml-1" />
                        {t('reject')}
                      </Button>
                      <Button
                        className="flex-1 h-12 rounded-xl gradient-blue border-0"
                        onClick={handleApprove}
                        disabled={approveMutation.isPending}
                        data-testid="button-approve"
                      >
                        {approveMutation.isPending ? (
                          <span className="flex items-center gap-1.5 text-xs">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {lang === 'ar' ? 'تحليل AI...' : 'AI Analysis...'}
                          </span>
                        ) : (
                          <><CheckCircle2 className="w-4 h-4 ml-1" />{t('approveAssign')}</>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Reject Form */}
                {selectedReport.status === 'pending' && showRejectForm && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-destructive">
                      <AlertTriangle className="w-5 h-5" />
                      <h3 className="font-semibold">{lang === 'ar' ? 'رفض البلاغ' : 'Reject Report'}</h3>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">{lang === 'ar' ? 'سبب الرفض (إلزامي)' : 'Rejection Reason (Required)'}</label>
                      <Textarea
                        placeholder={lang === 'ar' ? 'اكتب سبب رفض البلاغ هنا...' : 'Write the reason for rejection...'}
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        rows={3}
                        className="rounded-xl resize-none"
                        data-testid="input-rejection-reason"
                      />
                    </div>
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        className="flex-1 h-12 rounded-xl"
                        onClick={() => setShowRejectForm(false)}
                        data-testid="button-cancel-reject"
                      >
                        {lang === 'ar' ? 'رجوع' : 'Back'}
                      </Button>
                      <Button
                        variant="destructive"
                        className="flex-1 h-12 rounded-xl"
                        onClick={handleReject}
                        disabled={rejectMutation.isPending}
                        data-testid="button-confirm-reject"
                      >
                        {rejectMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>{lang === 'ar' ? 'تأكيد الرفض' : 'Confirm Rejection'}</>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Show rejection reason for already rejected */}
                {selectedReport.status === 'rejected' && selectedReport.adminNotes && (
                  <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-destructive mb-2">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="font-semibold text-sm">{lang === 'ar' ? 'سبب الرفض' : 'Rejection Reason'}</span>
                    </div>
                    <p className="text-sm">{selectedReport.adminNotes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MobileLayout>
  );
}
