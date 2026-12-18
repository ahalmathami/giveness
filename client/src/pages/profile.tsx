// صفحة الملف الشخصي: إدارة معلومات المستخدم الشخصية والأمان
// تتضمن: تعديل البيانات الشخصية، تغيير كلمة المرور، وتبديل اللغة
// قواعد كلمة المرور: 8 أحرف + كبير + صغير + رقم + رمز خاص
import { useState, useEffect } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { useLocation } from 'wouter';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { User, Lock, Mail, Phone, ChevronLeft, ChevronRight, LogOut, CheckCircle2, Loader2, Save, CreditCard, Globe, Headphones, Eye, EyeOff, Check, X } from 'lucide-react';

const passwordRules = [
  { key: 'length', test: (p: string) => p.length >= 8, ar: '8 أحرف على الأقل', en: 'At least 8 characters' },
  { key: 'upper', test: (p: string) => /[A-Z]/.test(p), ar: 'حرف كبير (A-Z)', en: 'Uppercase letter (A-Z)' },
  { key: 'lower', test: (p: string) => /[a-z]/.test(p), ar: 'حرف صغير (a-z)', en: 'Lowercase letter (a-z)' },
  { key: 'number', test: (p: string) => /[0-9]/.test(p), ar: 'رقم (0-9)', en: 'Number (0-9)' },
  { key: 'special', test: (p: string) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(p), ar: 'رمز خاص (!@#$...)', en: 'Special character (!@#$...)' },
];

type ActiveSection = 'none' | 'personal' | 'password' | 'payment' | 'support';

export default function ProfilePage() {
  const { user, logout, updateProfile, isLoading, error } = useAuth();
  const { t, lang, dir, setLang } = useI18n();
  const [, setLocation] = useLocation();

  const [activeSection, setActiveSection] = useState<ActiveSection>('none');
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [secondName, setSecondName] = useState(user?.secondName || '');
  const [thirdName, setThirdName] = useState(user?.thirdName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const ChevronIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const fullName = user ? `${user.firstName} ${user.secondName} ${user.thirdName}` : '';

  // مزامنة الحقول مع بيانات المستخدم عند تحديثها (بعد الحفظ أو تحميل الصفحة)
  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || '');
      setSecondName(user.secondName || '');
      setThirdName(user.thirdName || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    setLocation('/login');
  };

  const showSuccess = (msg: string) => {
    setSaveSuccess(true);
    setSuccessMessage(msg);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSaveProfile = async () => {
    const success = await updateProfile({
      firstName: firstName || undefined,
      secondName: secondName || undefined,
      thirdName: thirdName || undefined,
      email: email || undefined,
      phone: phone || undefined,
    });
    if (success) {
      showSuccess(lang === 'ar' ? 'تم حفظ المعلومات بنجاح' : 'Information saved successfully');
      setActiveSection('none');
    }
  };

  const handleChangePassword = async () => {
    setPasswordError('');

    const failedRules = passwordRules.filter(r => !r.test(newPassword));
    if (failedRules.length > 0) {
      setPasswordError(lang === 'ar' ? 'كلمة المرور الجديدة لا تستوفي الشروط المطلوبة' : 'New password does not meet the required criteria');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError(lang === 'ar' ? 'كلمات المرور غير متطابقة' : 'Passwords do not match');
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch(`/api/users/${user!.id}/change-password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPasswordError(data.message || (lang === 'ar' ? 'حدث خطأ' : 'An error occurred'));
      } else {
        showSuccess(lang === 'ar' ? 'تم تغيير كلمة المرور بنجاح' : 'Password changed successfully');
        setActiveSection('none');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      }
    } catch {
      setPasswordError(lang === 'ar' ? 'حدث خطأ في الاتصال' : 'Connection error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleBack = () => {
    setActiveSection('none');
    setPasswordError('');
  };

  const toggleLanguage = () => {
    setLang(lang === 'ar' ? 'en' : 'ar');
  };

  const menuItems = [
    { icon: User, label: lang === 'ar' ? 'المعلومات الشخصية' : 'Personal Info', action: () => setActiveSection('personal') },
    { icon: Lock, label: lang === 'ar' ? 'الأمان وكلمة المرور' : 'Security & Password', action: () => setActiveSection('password') },
    { icon: CreditCard, label: lang === 'ar' ? 'طرق الدفع' : 'Payment Methods', action: () => setActiveSection('payment') },
    { icon: Globe, label: lang === 'ar' ? 'اللغة' : 'Language', action: toggleLanguage, trailing: lang === 'ar' ? 'العربية' : 'English' },
    { icon: Headphones, label: lang === 'ar' ? 'التواصل مع الدعم' : 'Contact Support', action: () => setActiveSection('support') },
  ];

  const renderPersonalInfo = () => (
    <div className="space-y-4 mb-8">
      <button onClick={handleBack} className="flex items-center gap-2 text-primary text-sm mb-4" data-testid="button-back">
        {dir === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        {lang === 'ar' ? 'رجوع' : 'Back'}
      </button>
      <h3 className="text-lg font-bold mb-3">
        {lang === 'ar' ? 'المعلومات الشخصية' : 'Personal Info'}
      </h3>

      {/* رقم الهوية — عرض فقط لأنه معرّف فريد */}
      <div className="space-y-1">
        <Label className="text-white/70 text-xs">
          <CreditCard className="w-3.5 h-3.5 inline mr-1.5" />
          {lang === 'ar' ? 'رقم الهوية الوطنية (غير قابل للتعديل)' : 'National ID (read-only)'}
        </Label>
        <div className="h-12 rounded-xl bg-white/5 border border-white/10 flex items-center px-4 text-white/60 tracking-widest" dir="ltr" data-testid="text-national-id">
          {user?.nationalId}
        </div>
      </div>

      {/* الاسم الأول */}
      <div className="space-y-2">
        <Label htmlFor="firstName" className="text-white">
          <User className="w-4 h-4 inline mr-2" />
          {lang === 'ar' ? 'الاسم الأول' : 'First Name'}
        </Label>
        <Input
          id="firstName"
          type="text"
          placeholder={lang === 'ar' ? 'محمد' : 'Mohammed'}
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50"
          data-testid="input-first-name"
        />
      </div>

      {/* اسم الأب */}
      <div className="space-y-2">
        <Label htmlFor="secondName" className="text-white">
          <User className="w-4 h-4 inline mr-2" />
          {lang === 'ar' ? 'اسم الأب' : 'Father Name'}
        </Label>
        <Input
          id="secondName"
          type="text"
          placeholder={lang === 'ar' ? 'أحمد' : 'Ahmed'}
          value={secondName}
          onChange={(e) => setSecondName(e.target.value)}
          className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50"
          data-testid="input-second-name"
        />
      </div>

      {/* اسم العائلة */}
      <div className="space-y-2">
        <Label htmlFor="thirdName" className="text-white">
          <User className="w-4 h-4 inline mr-2" />
          {lang === 'ar' ? 'اسم العائلة' : 'Family Name'}
        </Label>
        <Input
          id="thirdName"
          type="text"
          placeholder={lang === 'ar' ? 'العلي' : 'Al-Ali'}
          value={thirdName}
          onChange={(e) => setThirdName(e.target.value)}
          className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50"
          data-testid="input-third-name"
        />
      </div>

      {/* البريد الإلكتروني */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-white">
          <Mail className="w-4 h-4 inline mr-2" />
          {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
        </Label>
        <Input
          id="email"
          type="email"
          placeholder="example@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50"
          dir="ltr"
          data-testid="input-email"
        />
      </div>

      {/* رقم الجوال */}
      <div className="space-y-2">
        <Label htmlFor="phone" className="text-white">
          <Phone className="w-4 h-4 inline mr-2" />
          {lang === 'ar' ? 'رقم الجوال' : 'Phone Number'}
        </Label>
        <Input
          id="phone"
          type="tel"
          placeholder="+966 50 123 4567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50"
          dir="ltr"
          data-testid="input-phone"
        />
      </div>

      <Button
        onClick={handleSaveProfile}
        disabled={isLoading}
        className="w-full h-12 rounded-xl gradient-blue border-0"
        data-testid="button-save"
      >
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <>
            <Save className="w-4 h-4 mr-2" />
            {lang === 'ar' ? 'حفظ' : 'Save'}
          </>
        )}
      </Button>
    </div>
  );

  const renderPasswordSection = () => (
    <div className="space-y-4 mb-8">
      <button onClick={handleBack} className="flex items-center gap-2 text-primary text-sm mb-4" data-testid="button-back-password">
        {dir === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        {lang === 'ar' ? 'رجوع' : 'Back'}
      </button>
      <h3 className="text-lg font-bold mb-3">
        {lang === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}
      </h3>

      {passwordError && (
        <div className="p-3 rounded-xl bg-destructive/20 border border-destructive/30 text-destructive text-sm text-center">
          {passwordError}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="currentPassword" className="text-white">
          {lang === 'ar' ? 'كلمة المرور الحالية' : 'Current Password'}
        </Label>
        <div className="relative">
          <Input
            id="currentPassword"
            type={showCurrentPassword ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12"
            dir="ltr"
            data-testid="input-current-password"
          />
          <button
            type="button"
            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
          >
            {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="newPassword" className="text-white">
          {lang === 'ar' ? 'كلمة المرور الجديدة' : 'New Password'}
        </Label>
        <div className="relative">
          <Input
            id="newPassword"
            type={showNewPassword ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50 pl-12"
            dir="ltr"
            data-testid="input-new-password"
          />
          <button
            type="button"
            onClick={() => setShowNewPassword(!showNewPassword)}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
          >
            {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {newPassword.length > 0 && (
        <div className="space-y-1.5 rounded-xl bg-white/5 p-3">
          <p className="text-xs font-medium text-white/60 mb-1">
            {lang === 'ar' ? 'شروط كلمة المرور:' : 'Password requirements:'}
          </p>
          {passwordRules.map(rule => {
            const passed = rule.test(newPassword);
            return (
              <div key={rule.key} className={`flex items-center gap-2 text-xs ${passed ? 'text-green-400' : 'text-white/40'}`}>
                {passed ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5 text-red-400" />}
                <span>{lang === 'ar' ? rule.ar : rule.en}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="confirmNewPassword" className="text-white">
          {lang === 'ar' ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
        </Label>
        <Input
          id="confirmNewPassword"
          type="password"
          value={confirmNewPassword}
          onChange={(e) => setConfirmNewPassword(e.target.value)}
          className="h-12 rounded-xl bg-white/10 border-white/20 text-white placeholder:text-white/50"
          dir="ltr"
          data-testid="input-confirm-new-password"
        />
      </div>

      <Button
        onClick={handleChangePassword}
        disabled={passwordLoading || !currentPassword || !newPassword || !confirmNewPassword}
        className="w-full h-12 rounded-xl gradient-blue border-0"
        data-testid="button-change-password"
      >
        {passwordLoading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <>
            <Lock className="w-4 h-4 mr-2" />
            {lang === 'ar' ? 'تغيير كلمة المرور' : 'Change Password'}
          </>
        )}
      </Button>
    </div>
  );

  const renderPayment = () => (
    <div className="space-y-4 mb-8">
      <button onClick={handleBack} className="flex items-center gap-2 text-primary text-sm mb-4" data-testid="button-back-payment">
        {dir === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        {lang === 'ar' ? 'رجوع' : 'Back'}
      </button>
      <h3 className="text-lg font-bold mb-3">
        {lang === 'ar' ? 'طرق الدفع' : 'Payment Methods'}
      </h3>
      <div className="p-6 bg-white/5 rounded-xl backdrop-blur-sm text-center">
        <CreditCard className="w-12 h-12 text-white/30 mx-auto mb-3" />
        <p className="text-white/60 text-sm">
          {lang === 'ar' ? 'قريباً... سيتم إضافة طرق الدفع' : 'Coming soon... Payment methods will be added'}
        </p>
      </div>
    </div>
  );

  const renderSupport = () => (
    <div className="space-y-4 mb-8">
      <button onClick={handleBack} className="flex items-center gap-2 text-primary text-sm mb-4" data-testid="button-back-support">
        {dir === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        {lang === 'ar' ? 'رجوع' : 'Back'}
      </button>
      <h3 className="text-lg font-bold mb-3">
        {lang === 'ar' ? 'التواصل مع الدعم' : 'Contact Support'}
      </h3>
      <div className="space-y-3">
        <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-white/60">{lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}</p>
              <p className="text-sm" dir="ltr">support@giveness.sa</p>
            </div>
          </div>
        </div>
        <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-white/60">{lang === 'ar' ? 'رقم الدعم' : 'Support Number'}</p>
              <p className="text-sm" dir="ltr">920-000-123</p>
            </div>
          </div>
        </div>
        <div className="p-4 bg-white/5 rounded-xl backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <Headphones className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-white/60">{lang === 'ar' ? 'المحادثة المباشرة' : 'Live Chat'}</p>
              <p className="text-sm text-white/60">
                {lang === 'ar' ? 'استخدم زر المحادثة في أسفل الشاشة' : 'Use the chat button at the bottom of the screen'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderMenu = () => (
    <div className="space-y-2 mb-8">
      <h3 className="text-sm text-muted-foreground mb-3">{t('accountSettings')}</h3>
      {menuItems.map((item, index) => (
        <button
          key={index}
          onClick={item.action}
          className="w-full flex items-center gap-4 p-4 bg-white/5 rounded-xl backdrop-blur-sm hover:bg-white/10 transition-colors"
          data-testid={`menu-${index}`}
        >
          <item.icon className="w-5 h-5 text-muted-foreground" />
          <span className="flex-1 text-right">{item.label}</span>
          {item.trailing ? (
            <span className="text-sm text-primary">{item.trailing}</span>
          ) : (
            <ChevronIcon className="w-5 h-5 text-muted-foreground" />
          )}
        </button>
      ))}
    </div>
  );

  return (
    <MobileLayout>
      <div className="bg-gradient-to-b from-[hsl(222,47%,11%)] to-[hsl(222,47%,16%)] min-h-screen text-white">
        <div className="px-4 py-6">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-lg font-bold">{t('profile')}</h1>
          </div>

          {saveSuccess && (
            <div className="mb-4 p-3 rounded-xl bg-green-500/20 border border-green-500/30 text-green-400 text-sm text-center">
              {successMessage}
            </div>
          )}

          {error && activeSection === 'personal' && (
            <div className="mb-4 p-3 rounded-xl bg-destructive/20 border border-destructive/30 text-destructive text-sm text-center">
              {error}
            </div>
          )}

          <div className="flex flex-col items-center mb-8">
            <div className="relative mb-4">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-3xl font-bold text-white">
                {user?.firstName?.charAt(0) || 'م'}
              </div>
              <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <h2 className="text-xl font-bold">{fullName}</h2>
            <p className="text-muted-foreground text-sm">{lang === 'ar' ? 'رقم الهوية: ' : 'ID: '}{user?.nationalId}</p>
            <p className="text-primary text-sm capitalize">{user?.role === 'admin' ? (lang === 'ar' ? 'مدير' : 'Admin') : user?.role === 'supervisor' ? (lang === 'ar' ? 'مشرف' : 'Supervisor') : (lang === 'ar' ? 'مستخدم' : 'User')}</p>
          </div>

          {activeSection === 'none' && renderMenu()}
          {activeSection === 'personal' && renderPersonalInfo()}
          {activeSection === 'password' && renderPasswordSection()}
          {activeSection === 'payment' && renderPayment()}
          {activeSection === 'support' && renderSupport()}

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 p-4 mt-8 text-destructive font-medium"
            data-testid="button-logout"
          >
            <LogOut className="w-5 h-5" />
            {t('logout')}
          </button>
        </div>
      </div>
    </MobileLayout>
  );
}
