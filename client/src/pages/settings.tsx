// صفحة الإعدادات العامة: قائمة روابط سريعة لإعدادات الحساب واللغة والمظهر
// تغيير اللغة (عربي/إنجليزي) يُحدّث اتجاه الصفحة (RTL/LTR) تلقائياً
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { ChevronLeft, ChevronRight, User, Lock, CreditCard, Bell, Globe, Moon, HelpCircle, LogOut } from 'lucide-react';

export default function SettingsPage() {
  const { t, lang, dir, setLang } = useI18n();

  const ChevronIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;

  const toggleLanguage = () => {
    const newLang = lang === 'ar' ? 'en' : 'ar';
    setLang(newLang);
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = newLang;
  };

  const menuItems = [
    { icon: User, label: t('personalInfo') },
    { icon: Lock, label: t('securityPassword') },
    { icon: CreditCard, label: t('paymentMethods') },
    { icon: Bell, label: lang === 'ar' ? 'الإشعارات' : 'Notifications' },
    { icon: Globe, label: lang === 'ar' ? 'اللغة' : 'Language', action: toggleLanguage, value: lang === 'ar' ? 'العربية' : 'English' },
    { icon: Moon, label: lang === 'ar' ? 'المظهر' : 'Appearance' },
    { icon: HelpCircle, label: lang === 'ar' ? 'المساعدة والدعم' : 'Help & Support' },
  ];

  return (
    <MobileLayout>
      <Header title={t('settings')} showBack />
      
      <div className="px-4 py-6 space-y-2">
        {menuItems.map((item, index) => (
          <button
            key={index}
            onClick={item.action}
            className="w-full flex items-center gap-4 p-4 bg-card rounded-2xl card-shadow hover:bg-muted/50 transition-colors"
            data-testid={`setting-${index}`}
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <item.icon className="w-5 h-5 text-primary" />
            </div>
            <span className="flex-1 text-right font-medium">{item.label}</span>
            {item.value && (
              <span className="text-sm text-muted-foreground">{item.value}</span>
            )}
            <ChevronIcon className="w-5 h-5 text-muted-foreground" />
          </button>
        ))}

        <button className="w-full flex items-center gap-4 p-4 mt-6 text-destructive">
          <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
            <LogOut className="w-5 h-5 text-destructive" />
          </div>
          <span className="flex-1 text-right font-medium">{t('logout')}</span>
        </button>
      </div>
    </MobileLayout>
  );
}
