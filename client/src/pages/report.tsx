// صفحة تقديم بلاغ جديد: تتيح للمستخدم الإبلاغ عن احتياج مسجد
// تدعم: اختيار نوع البلاغ (صيانة/بناء)، رفع صور متعددة، وتحديد الموقع تلقائياً
// الصور تُضغط قبل الرفع لتحسين الأداء وتجنب تجاوز حد 50MB

import { useState, useRef } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth-context';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Camera, X, MapPin, Navigation, Loader2 } from 'lucide-react';
import { useLocation } from 'wouter';

// دالة ضغط الصور: تُصغّر الصورة إلى عرض أقصى 800px بجودة 70% وتحوّلها إلى base64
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

export default function ReportPage() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const { user } = useAuth();
  const [, setPageLocation] = useLocation();
  const [reportType, setReportType] = useState<'maintenance' | 'construction'>('maintenance');
  const [mosqueName, setMosqueName] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [estimatedCost, setEstimatedCost] = useState<string>('');
  const [gettingLocation, setGettingLocation] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mutation = useMutation({
    mutationFn: (data: any) => api.reports.create(data),
    onSuccess: () => {
      toast({
        title: lang === 'ar' ? 'تم إرسال البلاغ' : 'Report Submitted',
        description: lang === 'ar' ? 'شكراً لك، سيتم مراجعة البلاغ قريباً' : 'Thank you, your report will be reviewed soon',
      });
      setMosqueName('');
      setDescription('');
      setImages([]);
      setLocation('');
      setLatitude(null);
      setLongitude(null);
      setEstimatedCost('');
    },
    onError: () => {
      toast({
        title: lang === 'ar' ? 'حدث خطأ' : 'Error occurred',
        variant: 'destructive',
      });
    },
  });

  const handleAddImage = () => {
    if (images.length < 5) {
      fileInputRef.current?.click();
    }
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
      setImages(prev => [...prev, compressed]);
    } catch {
      toast({ title: lang === 'ar' ? 'فشل تحميل الصورة' : 'Failed to load image', variant: 'destructive' });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleUseCurrentLocation = () => {
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocation(`${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`);
        setGettingLocation(false);
        toast({ title: lang === 'ar' ? 'تم تحديد الموقع' : 'Location detected' });
      },
      () => {
        setGettingLocation(false);
        toast({ title: lang === 'ar' ? 'فشل تحديد الموقع' : 'Failed to get location', variant: 'destructive' });
      }
    );
  };

  const handleSubmit = () => {
    if (!mosqueName || !description) {
      toast({ title: lang === 'ar' ? 'يرجى ملء جميع الحقول المطلوبة' : 'Please fill all required fields', variant: 'destructive' });
      return;
    }
    mutation.mutate({
      userId: user?.id,
      mosqueName,
      title: mosqueName,
      description,
      type: reportType,
      location,
      latitude,
      longitude,
      images: images.length > 0 ? images : undefined,
      estimatedCost: estimatedCost ? parseFloat(estimatedCost) : undefined,
      status: 'pending',
      aiPriorityScore: 0,
    });
  };

  return (
    <MobileLayout>
      <div className="px-4 py-4 space-y-6">
        <div className="flex items-center justify-between">
          <button className="text-muted-foreground" data-testid="button-close" onClick={() => setPageLocation('/')}>
            <X className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-bold">{t('reportNeed')}</h1>
          <button className="text-primary font-medium" data-testid="button-reset" onClick={() => { setMosqueName(''); setDescription(''); setImages([]); setLocation(''); setEstimatedCost(''); }}>
            {t('reset')}
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <Label className="text-base font-semibold">{t('projectType')}</Label>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <button
                onClick={() => setReportType('maintenance')}
                className={`p-4 rounded-xl border-2 text-center transition-all ${
                  reportType === 'maintenance'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-card text-foreground'
                }`}
                data-testid="type-maintenance"
              >
                <span className="font-medium">{t('maintenance')}</span>
              </button>
              <button
                onClick={() => setReportType('construction')}
                className={`p-4 rounded-xl border-2 text-center transition-all ${
                  reportType === 'construction'
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-card text-foreground'
                }`}
                data-testid="type-construction"
              >
                <span className="font-medium">{t('newConstruction')}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-semibold">{t('details')}</h3>
            
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">{t('mosqueName')}</Label>
              <Input
                placeholder={lang === 'ar' ? 'أدخل اسم المسجد إن وجد' : 'Enter mosque name if known'}
                value={mosqueName}
                onChange={(e) => setMosqueName(e.target.value)}
                className="h-12 rounded-xl bg-card border-border input-focus"
                data-testid="input-mosque-name"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">{t('description')}</Label>
              <Textarea
                placeholder={lang === 'ar' ? 'صف المشكلة أو الاحتياج بالتفصيل...' : 'Describe the damage or the need in detail...'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="rounded-xl bg-card border-border resize-none input-focus"
                data-testid="input-description"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">
                {lang === 'ar' ? 'التسعيرة الأولية (ر.س) — اختياري' : 'Initial Cost Estimate (SAR) — Optional'}
              </Label>
              <Input
                type="number"
                min="0"
                placeholder={lang === 'ar' ? 'أدخل تقديرك للتكلفة إن وجد' : 'Enter your cost estimate if available'}
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                className="h-12 rounded-xl bg-card border-border input-focus"
                data-testid="input-estimated-cost"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">{t('evidence')}</Label>
              <span className="text-sm text-muted-foreground">{images.length}/5</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
              data-testid="input-file"
            />

            <div className="flex gap-3 flex-wrap">
              {images.length < 5 && (
                <button
                  onClick={handleAddImage}
                  disabled={uploadingImage}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-primary/50 bg-primary/5 flex flex-col items-center justify-center gap-1 text-primary"
                  data-testid="button-add-photo"
                >
                  {uploadingImage ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <>
                      <Camera className="w-6 h-6" />
                      <span className="text-xs">{t('addPhoto')}</span>
                    </>
                  )}
                </button>
              )}
              {images.map((img, index) => (
                <div key={index} className="relative w-20 h-20">
                  <img
                    src={img}
                    alt={`${lang === 'ar' ? 'صورة' : 'Photo'} ${index + 1}`}
                    className="w-full h-full rounded-xl object-cover"
                  />
                  <button
                    onClick={() => handleRemoveImage(index)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-destructive text-white flex items-center justify-center"
                    data-testid={`remove-image-${index}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-base font-semibold">{t('location')}</Label>
            <div className="relative">
              <MapPin className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder={lang === 'ar' ? 'أدخل الموقع أو استخدم GPS' : 'Enter location or use GPS'}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-12 rounded-xl bg-card border-border pr-12 input-focus"
                data-testid="input-location"
              />
            </div>
            <Button
              variant="outline"
              className="w-full h-11 rounded-xl border-primary text-primary"
              data-testid="button-use-location"
              onClick={handleUseCurrentLocation}
              disabled={gettingLocation}
            >
              {gettingLocation ? (
                <Loader2 className="w-4 h-4 ml-2 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4 ml-2" />
              )}
              {lang === 'ar' ? 'استخدم موقعي الحالي' : 'Use Current Location'}
            </Button>
          </div>

          <Button 
            className="w-full gradient-blue border-0 rounded-xl h-14 text-lg font-semibold mt-6"
            onClick={handleSubmit}
            disabled={mutation.isPending}
            data-testid="button-submit"
          >
            {mutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              t('submit')
            )}
          </Button>
        </div>
      </div>
    </MobileLayout>
  );
}
