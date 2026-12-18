// وحدة API المركزية للواجهة الأمامية: جميع طلبات HTTP للخادم تمر عبر هذه الوحدة
const API_BASE = '/api';

// استخراج رمز JWT من التخزين المحلي وإعادته كـ Authorization header
function getAuthHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem('token');
    if (token) return { 'Authorization': `Bearer ${token}` };
  } catch {}
  return {};
}

// دالة مساعدة تُنفّذ طلب HTTP مع معالجة الأخطاء وإرفاق JWT تلقائياً
async function fetchApi(url: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders(), ...options?.headers },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || 'حدث خطأ');
  }
  return res.json();
}

// كائن API الموحّد يُنظّم جميع نقاط الوصول حسب الموضوع
export const api = {
  // عمليات المشاريع
  projects: {
    getAll: () => fetchApi('/projects'),
    getById: (id: number) => fetchApi(`/projects/${id}`),
    getBySupervisor: (id: string) => fetchApi(`/projects/supervisor/${id}`),
    create: (data: any) => fetchApi('/projects', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: any) => fetchApi(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    // جلب المشاريع القريبة من موقع جغرافي معين (مرتبة بالمسافة)
    getNearby: (lat: number, lng: number, radius?: number) =>
      fetchApi(`/projects/nearby?lat=${lat}&lng=${lng}${radius ? `&radius=${radius}` : ''}`),
  },

  // عمليات البلاغات
  reports: {
    getAll: () => fetchApi('/reports'),
    getByUser: (id: string) => fetchApi(`/reports/user/${id}`),
    create: (data: any) => fetchApi('/reports', { method: 'POST', body: JSON.stringify(data) }),
    // تحديث حالة البلاغ (approved / rejected) مع ملاحظات اختيارية
    updateStatus: (id: number, status: string, adminNotes?: string) => 
      fetchApi(`/reports/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, adminNotes }) }),
  },

  // عمليات التبرعات
  donations: {
    getByUser: (id: string) => fetchApi(`/donations/user/${id}`),
    getByProject: (id: number) => fetchApi(`/donations/project/${id}`),
    create: (data: any) => fetchApi('/donations', { method: 'POST', body: JSON.stringify(data) }),
    getStats: () => fetchApi('/donations/stats'),
    getUserStats: (userId: string) => fetchApi(`/donations/user-stats/${userId}`),
    // جلب التبرعات العينية لمشاريع مشرف معين
    getInKindBySupervisor: (supervisorId: string) => fetchApi(`/donations/in-kind/supervisor/${supervisorId}`),
  },

  // عمليات المستخدمين
  users: {
    getAll: (role?: string) => fetchApi(`/users${role ? `?role=${role}` : ''}`),
    updateRole: (id: string, role: string, supervisorType?: string) => 
      fetchApi(`/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role, supervisorType }) }),
    warn: (id: string) => fetchApi(`/users/${id}/warn`, { method: 'POST' }),
    getReportStats: (id: string) => fetchApi(`/users/${id}/report-stats`),
    ban: (id: string) => fetchApi(`/users/${id}/ban`, { method: 'PUT' }),
    delete: (id: string) => fetchApi(`/users/${id}`, { method: 'DELETE' }),
  },

  // عمليات المدير (تحتاج JWT للمدير)
  admin: {
    getStats: () => fetchApi('/admin/stats'),
    getMonitoringStats: () => fetchApi('/admin/monitoring-stats'),
    getSupervisorPerformance: () => fetchApi('/admin/supervisor-performance'),
  },

  // عمليات الإشعارات
  notifications: {
    getByUser: (id: string) => fetchApi(`/notifications/user/${id}`),
    markRead: (id: number) => fetchApi(`/notifications/${id}/read`, { method: 'POST' }),
    markAllRead: (id: string) => fetchApi(`/notifications/user/${id}/read-all`, { method: 'POST' }),
    create: (data: any) => fetchApi('/notifications', { method: 'POST', body: JSON.stringify(data) }),
  },

  // عمليات التقييمات
  feedback: {
    getByProject: (id: number) => fetchApi(`/feedback/project/${id}`),
    create: (data: any) => fetchApi('/feedback', { method: 'POST', body: JSON.stringify(data) }),
  },

  // عمليات المساجد
  mosques: {
    getAll: () => fetchApi('/mosques'),
    create: (data: any) => fetchApi('/mosques', { method: 'POST', body: JSON.stringify(data) }),
  },

  // عمليات الذكاء الاصطناعي (Gemini)
  ai: {
    // تحليل أولوية البلاغ: يُرسل الصور والوصف والتكلفة لـ Gemini ويعيد درجة + تفسير
    getPriorityScore: (data: {
      type?: string;
      issueType?: string;
      description?: string;
      location?: string;
      createdAt?: string;
      estimatedCost?: number;
      images?: string[];
    }) => fetchApi('/ai/priority-score', { method: 'POST', body: JSON.stringify(data) }),
  },

  // عمليات طلبات الترقية (user → supervisor)
  promotionRequests: {
    create: (data: any) => fetchApi('/promotion-requests', { method: 'POST', body: JSON.stringify(data) }),
    getAll: () => fetchApi('/promotion-requests'),
    getByUser: (userId: string) => fetchApi(`/promotion-requests/user/${userId}`),
    update: (id: number, data: any) => fetchApi(`/promotion-requests/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  },
};
