// مكوّن الهيكل الأساسي للتطبيق: يُغلّف كل صفحة بـ header وشريط التنقل السفلي
// يتحقق من المصادقة ويُعيد التوجيه لصفحة الدخول إن لم يكن المستخدم مسجلاً
import { ReactNode } from 'react';
import { BottomNav } from './bottom-nav';
import { useAuth } from '@/lib/auth-context';
import { Redirect } from 'wouter';
import { useI18n } from '@/lib/i18n';

interface MobileLayoutProps {
  children: ReactNode;
  showNav?: boolean;
}

export function MobileLayout({ children, showNav = true }: MobileLayoutProps) {
  const { isAuthenticated } = useAuth();
  const { dir } = useI18n();

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  return (
    <div className="mobile-container" dir={dir}>
      <div className="page-content">
        {children}
      </div>
      {showNav && <BottomNav />}
    </div>
  );
}
