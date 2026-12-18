// لوحة تحكم المشرف: الصفحة الرئيسية للمشرف
// تعرض: ترحيب بالاسم، إجمالي المشاريع المسندة، المشاريع المكتملة، وروابط سريعة
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { Loader2, Building2, CheckCircle2, MessageCircle, Headphones, ClipboardList } from 'lucide-react';

export default function SupervisorDashboard() {
  const { t, lang } = useI18n();
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['supervisor-projects', user?.id],
    queryFn: () => api.projects.getBySupervisor(user?.id || ''),
    enabled: !!user?.id,
  });
  const assignedProjects = data?.projects || [];
  const completedProjects = assignedProjects.filter((p: any) => p.progress === 100);

  if (isLoading) {
    return (
      <MobileLayout>
        <Header title={lang === 'ar' ? 'الرئيسية' : 'Home'} showNotification showLanguage />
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
      <Header title={lang === 'ar' ? 'الرئيسية' : 'Home'} showNotification showLanguage />

      <div className="px-4 py-6 space-y-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold" data-testid="text-welcome">
            {lang === 'ar' ? 'مرحباً، ' : 'Welcome, '}{user?.firstName} 👋
          </h1>
          <p className="text-sm text-muted-foreground">
            {lang === 'ar' ? 'إليك ملخص مشاريعك اليوم' : "Here's your projects summary today"}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-2xl p-4 space-y-3" data-testid="stat-assigned">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-3xl font-bold text-primary">{assignedProjects.length}</p>
              <p className="text-xs text-muted-foreground mt-1">{lang === 'ar' ? 'مشاريع موكلة' : 'Assigned Projects'}</p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 rounded-2xl p-4 space-y-3" data-testid="stat-completed">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-3xl font-bold text-emerald-600">{completedProjects.length}</p>
              <p className="text-xs text-muted-foreground mt-1">{lang === 'ar' ? 'مشاريع مكتملة' : 'Completed Projects'}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-semibold">{lang === 'ar' ? 'التواصل والدعم' : 'Communication & Support'}</h2>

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

        {assignedProjects.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold">{lang === 'ar' ? 'نظرة سريعة على المشاريع' : 'Projects Overview'}</h2>
            {assignedProjects.slice(0, 3).map((project: any) => (
              <div key={project.id} className="bg-card rounded-2xl p-4 card-shadow" data-testid={`project-quick-${project.id}`}>
                <div className="flex items-center gap-3">
                  <img
                    src={(project.images && project.images[0]) || 'https://images.unsplash.com/photo-1564769625905-50e93615e769?w=200'}
                    alt=""
                    className="w-12 h-12 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{lang === 'ar' ? project.title : (project.titleEn || project.title)}</p>
                    <p className="text-xs text-muted-foreground">{project.type === 'construction' ? t('newConstruction') : t('maintenance')}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-primary">{project.progress}%</p>
                    <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'الإنجاز' : 'Progress'}</p>
                  </div>
                </div>
                <div className="mt-3 w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary rounded-full h-2 transition-all"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MobileLayout>
  );
}
