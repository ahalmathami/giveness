// صفحة تسجيل الدخول والتسجيل الجديد
// تدعم: تسجيل دخول عادي بالهوية الوطنية، التسجيل الجديد (اسم ثلاثي + كلمة مرور)، ودخول المدير برمز خاص
// تحتوي على قواعد تحقق كلمة المرور (8 أحرف، كبير، صغير، رقم، رمز خاص)
import { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Globe, Eye, EyeOff, Loader2, Shield, Check, X, AlertCircle } from 'lucide-react';
import appIcon from '@assets/عطاء_1771171532326.png';

// قواعد التحقق من كلمة المرور مع اختبار لكل قاعدة ونص عربي/إنجليزي
const passwordRules = [
  { key: 'length', test: (p: string) => p.length >= 8, ar: '8 أحرف على الأقل', en: 'At least 8 characters' },
  { key: 'upper', test: (p: string) => /[A-Z]/.test(p), ar: 'حرف كبير (A-Z)', en: 'Uppercase letter (A-Z)' },
  { key: 'lower', test: (p: string) => /[a-z]/.test(p), ar: 'حرف صغير (a-z)', en: 'Lowercase letter (a-z)' },
  { key: 'number', test: (p: string) => /[0-9]/.test(p), ar: 'رقم (0-9)', en: 'Number (0-9)' },
  { key: 'special', test: (p: string) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(p), ar: 'رمز خاص (!@#$...)', en: 'Special character (!@#$...)' },
];

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { login, adminLogin, register, isLoading, error, clearError } = useAuth();
  const { t, lang, setLang, dir } = useI18n();
  const [isRegister, setIsRegister] = useState(false);
  
  const [nationalId, setNationalId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [thirdName, setThirdName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  const validateNationalId = (id: string) => {
    return /^\d{10}$/.test(id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    clearError();

    if (!validateNationalId(nationalId)) {
      setLocalError(lang === 'ar' ? 'رقم الهوية يجب أن يكون 10 أرقام' : 'National ID must be 10 digits');
      return;
    }

    if (isRegister) {
      if (!firstName || !secondName || !thirdName) {
        setLocalError(lang === 'ar' ? 'يرجى إدخال الاسم الثلاثي كاملاً' : 'Please enter your full name');
        return;
      }
      const failedRules = passwordRules.filter(r => !r.test(password));
      if (failedRules.length > 0) {
        setLocalError(lang === 'ar'
          ? 'كلمة المرور لا تستوفي الشروط المطلوبة'
          : 'Password does not meet the required criteria');
        return;
      }
      if (!confirmPassword || password !== confirmPassword) {
        setLocalError(lang === 'ar' ? 'كلمات المرور غير متطابقة' : 'Passwords do not match');
        return;
      }

      const success = await register({
        nationalId,
        firstName,
        secondName,
        thirdName,
        password,
        confirmPassword,
      });

      if (success) {
        setLocation('/dashboard');
      }
    } else {
      const success = await login(nationalId, password);
      if (success) {
        setLocation('/dashboard');
      }
    }
  };

  const toggleLanguage = () => {
    const newLang = lang === 'ar' ? 'en' : 'ar';
    setLang(newLang);
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = newLang;
  };

  const switchMode = () => {
    setIsRegister(!isRegister);
    setLocalError('');
    clearError();
    setNationalId('');
    setPassword('');
    setConfirmPassword('');
    setFirstName('');
    setSecondName('');
    setThirdName('');
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminCode.trim()) {
      setAdminError(lang === 'ar' ? 'يرجى إدخال رمز الدخول' : 'Please enter the access code');
      return;
    }
    setAdminError('');
    setAdminLoading(true);
    const success = await adminLogin(adminCode);
    setAdminLoading(false);
    if (success) {
      setAdminDialogOpen(false);
      setLocation('/dashboard');
    } else {
      setAdminError(lang === 'ar' ? 'رمز الدخول غير صحيح' : 'Invalid access code');
    }
  };

  const displayError = localError || error;

  return (
    <div className="mobile-container min-h-screen bg-background flex flex-col" dir={dir}>
      <div className="absolute top-4 left-4 z-10">
        <button 
          onClick={toggleLanguage}
          className="p-3 rounded-full bg-card shadow-md text-muted-foreground hover:text-foreground transition-colors"
          data-testid="button-language"
        >
          <Globe className="w-5 h-5" />
        </button>
      </div>

      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={() => { setAdminDialogOpen(true); setAdminCode(''); setAdminError(''); }}
          className="p-3 rounded-full bg-card shadow-md text-muted-foreground/60 hover:text-primary transition-colors"
          data-testid="button-admin-access"
        >
          <Shield className="w-5 h-5" />
        </button>
      </div>

      <Dialog open={adminDialogOpen} onOpenChange={setAdminDialogOpen}>
        <DialogContent className="rounded-2xl max-w-sm mx-auto" dir={dir}>
          <DialogHeader>
            <DialogTitle className="text-center text-xl">
              {lang === 'ar' ? 'دخول المدير' : 'Admin Access'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdminSubmit} className="space-y-4 mt-2">
            {adminError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center">
                {adminError}
              </div>
            )}
            <div className="space-y-2">
              <Label>{lang === 'ar' ? 'رمز الدخول' : 'Access Code'}</Label>
              <Input
                type="password"
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder={lang === 'ar' ? 'أدخل رمز الدخول' : 'Enter access code'}
                className="h-12 rounded-xl bg-card border-border input-focus text-center"
                dir="ltr"
                data-testid="input-admin-code"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-12 rounded-xl gradient-blue border-0 font-semibold shadow-lg"
              disabled={adminLoading}
              data-testid="button-admin-submit"
            >
              {adminLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                lang === 'ar' ? 'دخول' : 'Login'
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <div className="flex-1 flex flex-col justify-center px-6 py-12">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl mb-6 shadow-xl overflow-hidden">
            <img src={appIcon} alt="عطاء" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-3xl font-bold mb-2">{t('appName')}</h1>
          <p className="text-lg text-primary font-medium">Giveness</p>
          <p className="text-muted-foreground mt-2 text-sm">
            {lang === 'ar' ? 'منصة التبرعات للمساجد' : 'Mosque Donation Platform'}
          </p>
        </div>

        {displayError && (
          <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm text-center">
            {displayError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nationalId">
              {lang === 'ar' ? 'رقم الهوية الوطنية' : 'National ID'}
            </Label>
            <Input
              id="nationalId"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={10}
              placeholder={lang === 'ar' ? '1234567890' : '1234567890'}
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="h-12 rounded-xl bg-card border-border text-center input-focus text-lg tracking-widest"
              dir="ltr"
              data-testid="input-national-id"
            />
            <p className="text-xs text-muted-foreground text-center">
              {lang === 'ar' ? '10 أرقام' : '10 digits'}
            </p>
          </div>

          {isRegister && (
            <>
              <div className="space-y-2">
                <Label htmlFor="firstName">
                  {lang === 'ar' ? 'الاسم الأول' : 'First Name'}
                </Label>
                <Input
                  id="firstName"
                  placeholder={lang === 'ar' ? 'محمد' : 'Mohammed'}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="h-12 rounded-xl bg-card border-border input-focus"
                  data-testid="input-first-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="secondName">
                  {lang === 'ar' ? 'اسم الأب' : 'Father Name'}
                </Label>
                <Input
                  id="secondName"
                  placeholder={lang === 'ar' ? 'أحمد' : 'Ahmed'}
                  value={secondName}
                  onChange={(e) => setSecondName(e.target.value)}
                  className="h-12 rounded-xl bg-card border-border input-focus"
                  data-testid="input-second-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="thirdName">
                  {lang === 'ar' ? 'اسم العائلة' : 'Family Name'}
                </Label>
                <Input
                  id="thirdName"
                  placeholder={lang === 'ar' ? 'العلي' : 'Al-Ali'}
                  value={thirdName}
                  onChange={(e) => setThirdName(e.target.value)}
                  className="h-12 rounded-xl bg-card border-border input-focus"
                  data-testid="input-third-name"
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">
              {lang === 'ar' ? 'كلمة المرور' : 'Password'}
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 rounded-xl bg-card border-border text-left pl-12 input-focus"
                dir="ltr"
                data-testid="input-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {isRegister && password.length > 0 && (
            <div className="space-y-1.5 rounded-xl bg-muted/50 p-3" data-testid="password-rules">
              <p className="text-xs font-medium text-muted-foreground mb-1">
                {lang === 'ar' ? 'شروط كلمة المرور:' : 'Password requirements:'}
              </p>
              {passwordRules.map(rule => {
                const passed = rule.test(password);
                return (
                  <div key={rule.key} className={`flex items-center gap-2 text-xs ${passed ? 'text-green-600' : 'text-muted-foreground'}`}>
                    {passed ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5 text-red-400" />}
                    <span>{lang === 'ar' ? rule.ar : rule.en}</span>
                  </div>
                );
              })}
            </div>
          )}

          {isRegister && (
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">
                {lang === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'}
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`h-12 rounded-xl bg-card border-border text-left pl-12 input-focus ${confirmPassword.length > 0 && password !== confirmPassword ? 'border-destructive' : ''}`}
                  dir="ltr"
                  data-testid="input-confirm-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {confirmPassword.length > 0 && password !== confirmPassword && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/15 border border-destructive/40 text-destructive text-sm font-medium" data-testid="error-password-mismatch">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'كلمات المرور غير متطابقة' : 'Passwords do not match'}</span>
                </div>
              )}
              {confirmPassword.length > 0 && password === confirmPassword && (
                <div className="flex items-center gap-2 text-green-600 text-sm" data-testid="password-match-ok">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'كلمتا المرور متطابقتان' : 'Passwords match'}</span>
                </div>
              )}
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full h-14 rounded-xl gradient-blue border-0 text-lg font-semibold shadow-lg" 
            data-testid="button-submit"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              isRegister 
                ? (lang === 'ar' ? 'إنشاء حساب' : 'Create Account')
                : (lang === 'ar' ? 'تسجيل الدخول' : 'Login')
            )}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {isRegister 
              ? (lang === 'ar' ? 'لديك حساب؟' : 'Already have an account?')
              : (lang === 'ar' ? 'ليس لديك حساب؟' : "Don't have an account?")}
            {' '}
            <button 
              type="button" 
              onClick={switchMode}
              className="text-primary font-semibold hover:underline"
              data-testid="button-switch-mode"
            >
              {isRegister 
                ? (lang === 'ar' ? 'تسجيل الدخول' : 'Login')
                : (lang === 'ar' ? 'إنشاء حساب' : 'Create Account')}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
