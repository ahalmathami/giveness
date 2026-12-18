// لوحة تحكم المدير: نظرة عامة على المنصة مع إحصائيات وروابط سريعة
// تعرض: إحصائيات النظام، إشعارات، قائمة الملف الشخصي، وروابط لصفحات الإدارة
import { useState } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Link, useLocation } from 'wouter';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  CheckCircle2,
  Loader2,
  BarChart2,
  MessageSquare,
  Users,
  Bell,
  CheckCheck,
  Lock,
  LogOut,
} from 'lucide-react';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { t, lang, dir } = useI18n();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const { data: statsData, isLoading: statsLoading } = useQuery({ queryKey: ['admin-stats'], queryFn: api.admin.getStats });

  // جلب إشعارات المدير
  const { data: notifData, isLoading: notifLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => api.notifications.getByUser(user!.id),
    enabled: !!user?.id && notificationsOpen,
  });

  const notifications: any[] = notifData?.notifications || [];
  const unreadCount = notifications.filter((n: any) => !n.isRead).length;

  const stats = statsData?.stats || { totalUsers: 0, totalProjects: 0, activeProjects: 0, completedProjects: 0, totalDonations: 0, pendingReports: 0 };

  // تحديد جميع الإشعارات كمقروءة
  const markAllReadMutation = useMutation({
    mutationFn: () => api.notifications.markAllRead(user!.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });

  // تحديد إشعار واحد كمقروء
  const markReadMutation = useMutation({
    mutationFn: (id: number) => api.notifications.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] }),
  });

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logout();
    setLocation('/login');
  };

  // تنسيق التاريخ النسبي
  const formatTime = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 1) return lang === 'ar' ? 'الآن' : 'Just now';
    if (mins < 60) return lang === 'ar' ? `منذ ${mins} د` : `${mins}m ago`;
    if (hours < 24) return lang === 'ar' ? `منذ ${hours} س` : `${hours}h ago`;
    return lang === 'ar' ? `منذ ${days} ي` : `${days}d ago`;
  };

  // فتح الشات بوت
  const openChatbot = () => {
    const chatBtn = document.querySelector('[data-testid="button-chatbot"]') as HTMLButtonElement;
    if (chatBtn) chatBtn.click();
  };

  const ChevronIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;

  if (statsLoading) {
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
      <div className="px-4 py-4 space-y-6">

        {/* رأس الصفحة: أفاتار المدير + زر الإشعارات */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setProfileMenuOpen(true)}
            className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white font-bold text-lg shrink-0"
            data-testid="button-profile-avatar"
          >
            {user?.firstName?.charAt(0) || 'م'}
          </button>
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{t('welcomeBack')},</p>
            <h2 className="text-lg font-bold">{t('adminDashboard')}</h2>
          </div>
          <button
            onClick={() => setNotificationsOpen(true)}
            className="relative"
            data-testid="button-notifications"
          >
            <div className="w-10 h-10 rounded-full bg-card flex items-center justify-center">
              <Bell className="w-5 h-5 text-muted-foreground" />
            </div>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-white text-xs rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* شريط البحث */}
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            placeholder={lang === 'ar' ? 'بحث عن مستخدمين، مشاريع، أو IDs...' : 'Search users, projects, or IDs...'}
            className="w-full h-12 rounded-xl bg-card border border-border pr-12 pl-4 text-sm"
            data-testid="input-search"
          />
        </div>

        {/* بطاقتا إضافة دور والموافقات */}
        <div className="grid grid-cols-2 gap-3">
          <Link href="/users">
            <div className="bg-card rounded-2xl p-4 text-center card-shadow" data-testid="link-add-role">
              <UserPlus className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-xs">{t('addRole')}</p>
            </div>
          </Link>
          <Link href="/reports">
            <div className="bg-card rounded-2xl p-4 text-center card-shadow relative" data-testid="link-approvals">
              <CheckCircle2 className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-xs">{t('approvals')}</p>
              {stats.pendingReports > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-white text-xs rounded-full flex items-center justify-center">
                  {stats.pendingReports}
                </span>
              )}
            </div>
          </Link>
        </div>

        {/* بطاقتا التواصل */}
        <div>
          <h3 className="font-semibold mb-3">{lang === 'ar' ? 'التواصل والدعم' : 'Communication & Support'}</h3>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={openChatbot} className="bg-card rounded-2xl p-4 text-center card-shadow" data-testid="button-contact-supervisors">
              <MessageSquare className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'التواصل مع المشرفين' : 'Contact Supervisors'}</p>
            </button>
            <button onClick={openChatbot} className="bg-card rounded-2xl p-4 text-center card-shadow" data-testid="button-contact-users">
              <Users className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'التواصل مع المستخدمين' : 'Contact Users'}</p>
            </button>
          </div>
        </div>

        {/* إدارة المستخدمين + لوحة المراقبة */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">{t('userManagement')}</h3>
            <Link href="/users">
              <button className="text-primary text-sm">{t('allUsers')}</button>
            </Link>
          </div>
          <Link href="/monitoring" data-testid="link-monitoring">
            <div className="bg-gradient-to-l from-primary/10 to-primary/5 border border-primary/20 rounded-2xl p-4 flex items-center gap-3 card-shadow">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <BarChart2 className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">{lang === 'ar' ? 'لوحة المراقبة' : 'Monitoring Dashboard'}</p>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'إحصائيات، خريطة، أداء المشرفين' : 'Stats, map, supervisor performance'}</p>
              </div>
              <ChevronIcon className="w-4 h-4 text-primary" />
            </div>
          </Link>
        </div>
      </div>

      {/* لوحة الإشعارات */}
      <Sheet open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <SheetContent side="bottom" className="h-[75vh] rounded-t-3xl px-0 pb-0">
          <SheetHeader className="px-4 pb-3 border-b">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-base">
                {lang === 'ar' ? 'الإشعارات' : 'Notifications'}
                {unreadCount > 0 && (
                  <span className="mr-2 text-xs bg-primary text-white rounded-full px-2 py-0.5">{unreadCount}</span>
                )}
              </SheetTitle>
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-primary h-8"
                  onClick={() => markAllReadMutation.mutate()}
                  disabled={markAllReadMutation.isPending}
                  data-testid="button-mark-all-read"
                >
                  <CheckCheck className="w-4 h-4 ml-1" />
                  {lang === 'ar' ? 'تحديد الكل كمقروء' : 'Mark all read'}
                </Button>
              )}
            </div>
          </SheetHeader>
          <div className="overflow-y-auto h-[calc(75vh-80px)]">
            {notifLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Bell className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="font-medium text-sm">{lang === 'ar' ? 'لا توجد إشعارات' : 'No notifications'}</p>
                <p className="text-xs text-muted-foreground mt-1">{lang === 'ar' ? 'ستظهر إشعاراتك هنا' : 'Your notifications will appear here'}</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((notif: any) => (
                  <div
                    key={notif.id}
                    className={`px-4 py-3 flex gap-3 cursor-pointer hover:bg-muted/50 transition-colors ${!notif.isRead ? 'bg-primary/5' : ''}`}
                    onClick={() => { if (!notif.isRead) markReadMutation.mutate(notif.id); }}
                    data-testid={`notification-${notif.id}`}
                  >
                    <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${!notif.isRead ? 'bg-primary' : 'bg-transparent'}`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${!notif.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {lang === 'ar' ? notif.title : (notif.titleEn || notif.title)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {lang === 'ar' ? notif.message : (notif.messageEn || notif.message)}
                      </p>
                      {notif.createdAt && (
                        <p className="text-[10px] text-muted-foreground/70 mt-1">{formatTime(notif.createdAt)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* قائمة الصورة الشخصية للأدمن */}
      <Sheet open={profileMenuOpen} onOpenChange={setProfileMenuOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl px-4 pb-8">
          <SheetHeader className="pb-4 border-b mb-2">
            <SheetTitle className="text-base">{lang === 'ar' ? 'الحساب الشخصي' : 'My Account'}</SheetTitle>
          </SheetHeader>

          {/* معلومات المدير */}
          <div className="flex items-center gap-3 py-4 border-b mb-2">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white font-bold text-lg">
              {user?.firstName?.charAt(0) || 'م'}
            </div>
            <div>
              <p className="font-semibold text-sm">{user?.firstName} {user?.secondName} {user?.thirdName}</p>
              <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'مدير النظام' : 'System Admin'}</p>
            </div>
          </div>

          {/* تغيير كلمة المرور */}
          <Link href="/profile" onClick={() => setProfileMenuOpen(false)}>
            <div className="flex items-center gap-4 py-4 rounded-xl hover:bg-muted/50 transition-colors cursor-pointer px-2" data-testid="link-change-password">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Lock className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-sm">{lang === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}</p>
                <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تحديث كلمة المرور الخاصة بك' : 'Update your password'}</p>
              </div>
              <ChevronIcon className="w-4 h-4 text-muted-foreground" />
            </div>
          </Link>

          {/* تسجيل الخروج */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 py-4 rounded-xl hover:bg-destructive/5 transition-colors px-2 text-destructive"
            data-testid="button-logout"
          >
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <LogOut className="w-5 h-5 text-destructive" />
            </div>
            <div className="flex-1 text-right">
              <p className="font-medium text-sm">{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</p>
              <p className="text-xs text-muted-foreground text-right">{lang === 'ar' ? 'الخروج من حساب المدير' : 'Exit admin account'}</p>
            </div>
          </button>
        </SheetContent>
      </Sheet>

    </MobileLayout>
  );
}
