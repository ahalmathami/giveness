// سياق المصادقة: يُدير حالة المستخدم المسجّل دخوله في كامل التطبيق
// يوفر: تسجيل الدخول، تسجيل الخروج، التسجيل الجديد، دخول المدير، وتحديث الملف الشخصي
import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

// أنواع الأدوار المتاحة في المنصة
export type UserRole = 'user' | 'supervisor' | 'admin';

// واجهة بيانات المستخدم المسجّل
export interface User {
  id: string;
  nationalId: string;
  firstName: string;
  secondName: string;
  thirdName: string;
  role: UserRole;
  email?: string | null;
  phone?: string | null;
  avatar?: string | null;
  createdAt: Date;
}

// واجهة بيانات التسجيل الجديد
interface RegisterData {
  nationalId: string;
  firstName: string;
  secondName: string;
  thirdName: string;
  password: string;
  confirmPassword: string;
}

// واجهة سياق المصادقة: جميع القيم والدوال المتاحة عبر useAuth()
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (nationalId: string, password: string) => Promise<boolean>;
  adminLogin: (accessCode: string) => Promise<boolean>;
  logout: () => void;
  register: (data: RegisterData) => Promise<boolean>;
  updateProfile: (data: { firstName?: string; secondName?: string; thirdName?: string; email?: string; phone?: string }) => Promise<boolean>;
  clearError: () => void;
}

// إنشاء سياق المصادقة بقيمة افتراضية undefined
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// مزوّد سياق المصادقة: يُغلّف التطبيق ويوفر حالة المصادقة لجميع المكونات الفرعية
export function AuthProvider({ children }: { children: ReactNode }) {
  // تحميل المستخدم من localStorage عند بدء التطبيق
  // إذا وُجد مستخدم بدون token، يعني جلسة قديمة → يُحذف لإجبار إعادة الدخول
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (saved && token) return JSON.parse(saved);
    if (saved && !token) localStorage.removeItem('user');
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // مزامنة بيانات المستخدم مع localStorage عند كل تغيير في حالة المستخدم
  useEffect(() => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    } else {
      localStorage.removeItem('user');
    }
  }, [user]);

  // تسجيل الدخول بالهوية الوطنية وكلمة المرور
  // يخزن JWT في localStorage لاستخدامه في طلبات API اللاحقة
  const login = async (nationalId: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nationalId, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'حدث خطأ في تسجيل الدخول');
        return false;
      }

      setUser(data.user);
      if (data.token) localStorage.setItem('token', data.token);
      return true;
    } catch (err) {
      setError('حدث خطأ في الاتصال بالخادم');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // دخول المدير برمز الوصول الخاص (يختلف عن تسجيل الدخول العادي)
  const adminLogin = async (accessCode: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessCode }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'حدث خطأ في دخول المدير');
        return false;
      }
      setUser(data.user);
      if (data.token) localStorage.setItem('token', data.token);
      return true;
    } catch (err) {
      setError('حدث خطأ في الاتصال بالخادم');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // تسجيل الخروج: مسح بيانات المستخدم و JWT من الذاكرة والتخزين المحلي
  const logout = () => {
    setUser(null);
    setError(null);
    localStorage.removeItem('token');
  };

  // تسجيل مستخدم جديد بالبيانات المقدمة
  const register = async (data: RegisterData): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || 'حدث خطأ في التسجيل');
        return false;
      }

      setUser(result.user);
      if (result.token) localStorage.setItem('token', result.token);
      return true;
    } catch (err) {
      setError('حدث خطأ في الاتصال بالخادم');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // تحديث الملف الشخصي للمستخدم الحالي (الاسم الثلاثي، البريد، الهاتف)
  const updateProfile = async (data: { firstName?: string; secondName?: string; thirdName?: string; email?: string; phone?: string }): Promise<boolean> => {
    if (!user) return false;
    
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/users/${user.id}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || 'حدث خطأ في تحديث الملف الشخصي');
        return false;
      }

      setUser(result.user);
      return true;
    } catch (err) {
      setError('حدث خطأ في الاتصال بالخادم');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // مسح رسالة الخطأ الحالية
  const clearError = () => setError(null);

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated: !!user, 
      isLoading, 
      error, 
      login,
      adminLogin,
      logout, 
      register, 
      updateProfile,
      clearError 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook مخصص للوصول إلى سياق المصادقة من أي مكوّن
// يُرمى خطأ إذا استُخدم خارج AuthProvider
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
