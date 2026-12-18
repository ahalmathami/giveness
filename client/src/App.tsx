// المكوّن الجذري للتطبيق: يُهيئ مزوّدي السياق وجهاز التوجيه
import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { I18nProvider } from "@/lib/i18n";
import { AIChatbot } from "@/components/ai-chatbot";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import UserDashboard from "@/pages/user-dashboard";
import SupervisorDashboard from "@/pages/supervisor-dashboard";
import AdminDashboard from "@/pages/admin-dashboard";
import ProjectsPage from "@/pages/projects";
import ReportPage from "@/pages/report";
import DonationsPage from "@/pages/donations";
import ProfilePage from "@/pages/profile";
import AdminReportsPage from "@/pages/admin-reports";
import AdminUsersPage from "@/pages/admin-users";
import SupervisorInventoryPage from "@/pages/supervisor-inventory";
import SupervisorProgressPage from "@/pages/supervisor-progress";
import SettingsPage from "@/pages/settings";
import ProjectDetail from "@/pages/project-detail";
import AdminMonitoringPage from "@/pages/admin-monitoring";
import InKindDonationsPage from "@/pages/in-kind-donations";

// مكوّن التوجيه بحسب الدور: يُعيد توجيه المستخدم للوحة التحكم المناسبة
// admin → لوحة الإدارة | supervisor → لوحة المشرف | user → لوحة المتبرع
function DashboardRouter() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  switch (user?.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'supervisor':
      return <SupervisorDashboard />;
    default:
      return <UserDashboard />;
  }
}

// مكوّن التوجيه الرئيسي: يُعرّف جميع مسارات التطبيق
function Router() {
  return (
    <Switch>
      {/* إعادة توجيه الصفحة الرئيسية إلى صفحة تسجيل الدخول */}
      <Route path="/" component={() => <Redirect to="/login" />} />
      <Route path="/login" component={LoginPage} />
      {/* لوحة التحكم: تُوجَّه حسب دور المستخدم */}
      <Route path="/dashboard" component={DashboardRouter} />
      <Route path="/projects" component={ProjectsPage} />
      <Route path="/projects/:id" component={ProjectDetail} />
      <Route path="/report" component={ReportPage} />
      <Route path="/donations" component={DonationsPage} />
      <Route path="/profile" component={ProfilePage} />
      {/* مسارات المدير */}
      <Route path="/reports" component={AdminReportsPage} />
      <Route path="/users" component={AdminUsersPage} />
      <Route path="/monitoring" component={AdminMonitoringPage} />
      {/* مسارات المشرف */}
      <Route path="/inventory" component={SupervisorInventoryPage} />
      <Route path="/progress" component={SupervisorProgressPage} />
      <Route path="/in-kind-donations" component={InKindDonationsPage} />
      <Route path="/settings" component={SettingsPage} />
      {/* صفحة 404 للمسارات غير المعرّفة */}
      <Route component={NotFound} />
    </Switch>
  );
}

// المكوّن الجذري: يُغلّف التطبيق بطبقات السياق المطلوبة
// QueryClientProvider → React Query | I18nProvider → الترجمة | AuthProvider → المصادقة
function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <TooltipProvider>
            {/* إشعارات Toast العالمية */}
            <Toaster />
            <Router />
            {/* زر الدردشة الذكية يظهر في كل الصفحات */}
            <AIChatbot />
          </TooltipProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
