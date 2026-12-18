// مكوّن شريط التنقل السفلي: يعرض الروابط المناسبة حسب دور المستخدم
// user: الرئيسية، المشاريع، تبرع، تبرعاتي، الملف
// supervisor: الرئيسية، المشاريع، التقدم، الملف
// admin: الرئيسية، البلاغات، المستخدمين، المراقبة، الإعدادات
import { Link, useLocation } from 'wouter';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import {
  Home,
  Building2,
  Heart,
  User,
  FileText,
  BarChart3,
  Users,
  Settings,
  Search,
  Plus,
  BarChart2,
  Package,
} from 'lucide-react';

export function BottomNav() {
  const [location] = useLocation();
  const { t, lang } = useI18n();
  const { user } = useAuth();

  const userNavItems = [
    { href: '/dashboard', icon: Home, label: t('home') },
    { href: '/donations', icon: Heart, label: t('myDonations') },
    { href: '/profile', icon: User, label: t('profile') },
  ];

  const supervisorNavItems = [
    { href: '/dashboard', icon: Home, label: t('home') },
    { href: '/progress', icon: BarChart3, label: t('updates') },
    { href: '/projects', icon: Building2, label: t('projects') },
    { href: '/in-kind-donations', icon: Package, label: lang === 'ar' ? 'العينية' : 'In-Kind' },
    { href: '/profile', icon: User, label: t('profile') },
  ];

  const adminNavItems = [
    { href: '/dashboard', icon: Home, label: t('home') },
    { href: '/projects', icon: Building2, label: t('projects') },
    { href: '/users', icon: Users, label: t('users') },
    { href: '/monitoring', icon: BarChart2, label: lang === 'ar' ? 'مراقبة' : 'Monitor' },
    { href: '/profile', icon: User, label: t('profile') },
  ];

  const navItems = user?.role === 'admin' 
    ? adminNavItems 
    : user?.role === 'supervisor' 
    ? supervisorNavItems 
    : userNavItems;

  return (
    <>
      {user?.role === 'user' && (
        <Link href="/report">
          <button className="fab-button flex items-center justify-center text-white" data-testid="fab-report">
            <Plus className="w-6 h-6" />
          </button>
        </Link>
      )}
      <nav className="bottom-nav">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href === '/dashboard' && location === '/');
            return (
              <Link key={item.href} href={item.href}>
                <button
                  className={cn(
                    'flex flex-col items-center gap-1 px-4 py-2 transition-colors',
                    isActive ? 'text-primary' : 'text-muted-foreground'
                  )}
                  data-testid={`nav-${item.href.replace('/', '')}`}
                >
                  <item.icon className={cn('w-6 h-6', isActive && 'stroke-[2.5px]')} />
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
