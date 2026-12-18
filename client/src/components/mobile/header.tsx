// مكوّن رأس الصفحة (Header): يعرض عنوان الصفحة مع زر الرجوع والإشعارات وتبديل اللغة
// تبديل اللغة يُحدّث اتجاه الصفحة (RTL/LTR) وسمة HTML تلقائياً
// زر الإشعارات يفتح لوحة جانبية تعرض الإشعارات الحقيقية من الـ API
import { useState } from 'react';
import { ArrowRight, Bell, Globe, CheckCheck, Loader2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth-context';
import { Link } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  showNotification?: boolean;
  showLanguage?: boolean;
  rightAction?: React.ReactNode;
}

export function Header({ title, showBack, showNotification, showLanguage, rightAction }: HeaderProps) {
  const { lang, setLang, dir } = useI18n();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // جلب إشعارات المستخدم من الـ API
  const { data: notifData, isLoading: notifLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => api.notifications.getByUser(user!.id),
    enabled: !!user?.id && notificationsOpen,
  });

  const notifications: any[] = notifData?.notifications || [];
  const unreadCount = notifications.filter((n: any) => !n.isRead).length;

  // تحديد جميع الإشعارات كمقروءة
  const markAllReadMutation = useMutation({
    mutationFn: () => api.notifications.markAllRead(user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  // تحديد إشعار واحد كمقروء
  const markReadMutation = useMutation({
    mutationFn: (id: number) => api.notifications.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  const toggleLanguage = () => {
    setLang(lang === 'ar' ? 'en' : 'ar');
    document.documentElement.dir = lang === 'ar' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang === 'ar' ? 'en' : 'ar';
  };

  // تنسيق التاريخ النسبي للإشعار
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

  return (
    <>
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {showBack && (
              <Link href="/dashboard">
                <button className="p-2 -m-2 text-foreground" data-testid="button-back">
                  <ArrowRight className={`w-5 h-5 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
                </button>
              </Link>
            )}
            <h1 className="text-lg font-bold">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            {showLanguage && (
              <button
                onClick={toggleLanguage}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-language"
              >
                <Globe className="w-5 h-5" />
              </button>
            )}
            {showNotification && (
              <button
                onClick={() => setNotificationsOpen(true)}
                className="p-2 text-muted-foreground hover:text-foreground transition-colors relative"
                data-testid="button-notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-primary rounded-full text-white text-[9px] flex items-center justify-center font-bold">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
                {unreadCount === 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
                )}
              </button>
            )}
            {rightAction}
          </div>
        </div>
      </header>

      {/* لوحة الإشعارات */}
      <Sheet open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <SheetContent side="bottom" className="h-[75vh] rounded-t-3xl px-0 pb-0">
          <SheetHeader className="px-4 pb-3 border-b">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-base">
                {lang === 'ar' ? 'الإشعارات' : 'Notifications'}
                {unreadCount > 0 && (
                  <span className="mr-2 text-xs bg-primary text-white rounded-full px-2 py-0.5">
                    {unreadCount}
                  </span>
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
                <p className="text-xs text-muted-foreground mt-1">
                  {lang === 'ar' ? 'ستظهر إشعاراتك هنا' : "Your notifications will appear here"}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((notif: any) => (
                  <div
                    key={notif.id}
                    className={`px-4 py-3 flex gap-3 cursor-pointer hover:bg-muted/50 transition-colors ${!notif.isRead ? 'bg-primary/5' : ''}`}
                    onClick={() => {
                      if (!notif.isRead) markReadMutation.mutate(notif.id);
                    }}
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
    </>
  );
}
