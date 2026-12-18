// صفحة متابعة تقدم المشاريع للمشرف: عرض مشاريعه مع إمكانية تحديث نسبة الإنجاز
// يُمكّن المشرف من: تحديث نسبة الإنجاز (0-100%)، إضافة ملاحظات، ورفع صور للتوثيق

import { useState, useRef } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Clock, MapPin, Camera, CheckCircle2, Loader2, Building2, X } from 'lucide-react';

// دالة ضغط الصور: تُصغّر الصورة وتحوّلها إلى base64 لرفعها مع تحديث التقدم
function compressImage(file: File, maxWidth = 800, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function SupervisorProgressPage() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  const [progress, setProgress] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [updateImages, setUpdateImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['supervisor-projects', user?.id],
    queryFn: () => api.projects.getBySupervisor(user?.id || ''),
    enabled: !!user?.id,
  });
  const projects = data?.projects || [];

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.projects.update(selectedProject.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supervisor-projects'] });
      setShowUpdateDialog(false);
      setSelectedProject(null);
      setRemarks('');
      setUpdateImages([]);
      toast({
        title: lang === 'ar' ? 'تم نشر التحديث' : 'Update Posted',
        description: lang === 'ar' ? 'تم إرسال التحديث بنجاح' : 'Update posted successfully',
      });
    },
    onError: () => {
      toast({ title: lang === 'ar' ? 'حدث خطأ' : 'Error occurred', variant: 'destructive' });
    },
  });

  const milestones = [0, 25, 50, 75, 100];

  const openUpdateDialog = (project: any) => {
    setSelectedProject(project);
    setProgress(project.progress || 0);
    setRemarks('');
    setUpdateImages([]);
    setShowUpdateDialog(true);
  };

  const handlePostUpdate = () => {
    if (!selectedProject) return;
    const updateData: any = { progress };
    if (updateImages.length > 0) {
      const existingImages = selectedProject.images || [];
      updateData.images = [...existingImages, ...updateImages];
    }
    updateMutation.mutate(updateData);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: lang === 'ar' ? 'يرجى اختيار صورة' : 'Please select an image', variant: 'destructive' });
      return;
    }
    setUploadingImage(true);
    try {
      const compressed = await compressImage(file);
      setUpdateImages(prev => [...prev, compressed]);
    } catch {
      toast({ title: lang === 'ar' ? 'فشل تحميل الصورة' : 'Failed to load image', variant: 'destructive' });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <MobileLayout>
        <Header title={lang === 'ar' ? 'التحديثات' : 'Updates'} showNotification showLanguage />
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
      <Header title={lang === 'ar' ? 'التحديثات' : 'Updates'} showNotification showLanguage />

      <div className="px-4 py-6 space-y-4">
        <p className="text-sm text-muted-foreground">
          {lang === 'ar' ? 'اضغط على أي مشروع لإضافة تحديث دوري' : 'Tap any project to add a progress update'}
        </p>

        {projects.length === 0 ? (
          <div className="text-center py-12">
            <Building2 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">{lang === 'ar' ? 'لا توجد مشاريع مسندة إليك' : 'No projects assigned to you'}</p>
          </div>
        ) : (
          projects.map((project: any) => (
            <button
              key={project.id}
              onClick={() => openUpdateDialog(project)}
              className="w-full bg-card rounded-2xl overflow-hidden card-shadow text-right"
              data-testid={`update-project-${project.id}`}
            >
              <div className="relative h-32">
                <img
                  src={(project.images && project.images[0]) || 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=400'}
                  alt=""
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium text-white ${project.type === 'maintenance' ? 'bg-amber-500' : 'bg-primary'}`}>
                    {project.type === 'maintenance' ? t('maintenance') : t('newConstruction')}
                  </span>
                </div>
                <div className="absolute bottom-3 right-3 flex items-center gap-1 text-white text-xs bg-black/50 rounded-full px-2 py-1">
                  <Clock className="w-3 h-3" />
                  <span>{new Date(project.updatedAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
                </div>
                <div className="absolute bottom-3 left-3 bg-primary text-white text-sm font-bold rounded-full px-3 py-1">
                  {project.progress}%
                </div>
              </div>
              <div className="p-4 space-y-2">
                <h3 className="font-bold">{lang === 'ar' ? project.title : (project.titleEn || project.title)}</h3>
                {project.location && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    <span>{project.location}</span>
                  </div>
                )}
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary rounded-full h-2 transition-all" style={{ width: `${project.progress}%` }} />
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      <Dialog open={showUpdateDialog} onOpenChange={(open) => { if (!open) { setShowUpdateDialog(false); setSelectedProject(null); } }}>
        <DialogContent className="max-w-[400px] w-[95vw] max-h-[85vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{lang === 'ar' ? 'إضافة تحديث' : 'Add Update'}</DialogTitle>
          </DialogHeader>
          {selectedProject && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <img
                  src={(selectedProject.images && selectedProject.images[0]) || 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=100'}
                  alt=""
                  className="w-14 h-14 rounded-xl object-cover"
                />
                <div>
                  <h3 className="font-bold text-sm">{lang === 'ar' ? selectedProject.title : (selectedProject.titleEn || selectedProject.title)}</h3>
                  <p className="text-xs text-muted-foreground">{selectedProject.type === 'construction' ? t('newConstruction') : t('maintenance')}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">{t('projectMilestone')}</h3>
                  <span className="text-2xl font-bold text-primary">{progress}%</span>
                </div>
                <div className="flex items-center gap-1">
                  {milestones.map((milestone) => (
                    <button
                      key={milestone}
                      onClick={() => setProgress(milestone)}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        progress >= milestone
                          ? 'bg-primary text-white'
                          : 'bg-muted text-muted-foreground'
                      }`}
                      data-testid={`milestone-${milestone}`}
                    >
                      {milestone}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-sm">{lang === 'ar' ? 'صور التحديث' : 'Update Photos'}</h3>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="flex gap-2 flex-wrap">
                  {updateImages.length < 3 && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="w-16 h-16 rounded-xl border-2 border-dashed border-primary/50 bg-primary/5 flex flex-col items-center justify-center text-primary"
                      data-testid="button-add-update-photo"
                    >
                      {uploadingImage ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Camera className="w-5 h-5" />
                      )}
                    </button>
                  )}
                  {updateImages.map((img, idx) => (
                    <div key={idx} className="relative w-16 h-16">
                      <img src={img} alt="" className="w-full h-full rounded-xl object-cover" />
                      <button
                        onClick={() => setUpdateImages(prev => prev.filter((_, i) => i !== idx))}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold text-sm">{t('supervisorRemarks')}</h3>
                <Textarea
                  placeholder={lang === 'ar' ? 'اكتب ملاحظاتك عن التقدم الحالي...' : 'Write your remarks about current progress...'}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={3}
                  className="rounded-xl resize-none text-sm"
                  data-testid="input-remarks"
                />
              </div>

              <Button
                className="w-full gradient-blue border-0 rounded-xl h-12 font-semibold"
                onClick={handlePostUpdate}
                disabled={updateMutation.isPending}
                data-testid="button-post-update"
              >
                {updateMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5 ml-2" />
                    {t('postUpdate')}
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
