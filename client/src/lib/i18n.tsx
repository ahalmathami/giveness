// وحدة الترجمة والتدويل (i18n): توفر ترجمة ثنائية اللغة (عربي/إنجليزي) لكل التطبيق
// تُعرّف قاموس الترجمات وسياق اللغة وHook للوصول إليها من أي مكوّن
// اللغة الافتراضية: عربية (RTL)
import { createContext, useContext, useState, ReactNode } from 'react';

// نوع اللغة: عربي أو إنجليزي
type Language = 'ar' | 'en';

interface Translations {
  [key: string]: {
    ar: string;
    en: string;
  };
}

const translations: Translations = {
  appName: { ar: 'عطاء', en: 'Giveness' },
  welcomeBack: { ar: 'مرحباً بعودتك', en: 'Welcome back' },
  totalContribution: { ar: 'إجمالي المساهمات', en: 'Total Contribution' },
  lastDonation: { ar: 'آخر تبرع', en: 'Last donation' },
  daysAgo: { ar: 'أيام مضت', en: 'days ago' },
  donateAgain: { ar: 'تبرع مجدداً', en: 'Donate Again' },
  yourImpact: { ar: 'أثرك', en: 'Your Impact' },
  mosquesHelped: { ar: 'مساجد ساعدتها', en: 'Mosques Helped' },
  worshippers: { ar: 'مصلي', en: 'Worshippers' },
  sqMeters: { ar: 'متر مربع', en: 'Sq. Meters' },
  activeProjects: { ar: 'المشاريع النشطة', en: 'Active Projects' },
  seeAll: { ar: 'عرض الكل', en: 'See All' },
  inProgress: { ar: 'قيد التنفيذ', en: 'In Progress' },
  fundingPhase: { ar: 'مرحلة التمويل', en: 'Funding Phase' },
  foundation: { ar: 'الأساسات', en: 'Foundation' },
  initialFunding: { ar: 'التمويل الأولي', en: 'Initial Funding' },
  home: { ar: 'الرئيسية', en: 'Home' },
  projects: { ar: 'المشاريع', en: 'Projects' },
  myDonations: { ar: 'تبرعاتي', en: 'My Donations' },
  profile: { ar: 'الملف', en: 'Profile' },
  reports: { ar: 'البلاغات', en: 'Reports' },
  donate: { ar: 'تبرع', en: 'Donate' },
  donateNow: { ar: 'تبرع الآن', en: 'Donate Now' },
  browseProjects: { ar: 'تصفح المشاريع', en: 'Browse Projects' },
  search: { ar: 'بحث', en: 'Search' },
  searchByMosque: { ar: 'بحث باسم المسجد أو المدينة', en: 'Search by mosque name or city' },
  verified: { ar: 'موثق', en: 'Verified' },
  urgent: { ar: 'عاجل', en: 'Urgent' },
  aiPriority: { ar: 'أولوية الذكاء', en: 'AI Priority' },
  funded: { ar: 'ممول', en: 'Funded' },
  reportNeed: { ar: 'تقديم بلاغ', en: 'Report a Need' },
  projectType: { ar: 'نوع المشروع', en: 'Project Type' },
  maintenance: { ar: 'صيانة', en: 'Maintenance' },
  newConstruction: { ar: 'بناء جديد', en: 'New Construction' },
  details: { ar: 'التفاصيل', en: 'Details' },
  mosqueName: { ar: 'اسم المسجد', en: 'Mosque Name' },
  description: { ar: 'الوصف', en: 'Description' },
  evidence: { ar: 'الأدلة', en: 'Evidence' },
  addPhoto: { ar: 'إضافة صورة', en: 'Add Photo' },
  location: { ar: 'الموقع', en: 'Location' },
  reset: { ar: 'إعادة تعيين', en: 'Reset' },
  submit: { ar: 'إرسال', en: 'Submit' },
  selectDonationType: { ar: 'اختر نوع التبرع', en: 'Select Donation Type' },
  youAreSupporting: { ar: 'أنت تدعم', en: 'You are supporting' },
  chooseHowToDonate: { ar: 'اختر طريقة التبرع', en: 'Choose how to donate' },
  financialContribution: { ar: 'مساهمة مالية', en: 'Financial Contribution' },
  inKindDonation: { ar: 'تبرع عيني', en: 'In-Kind Donation' },
  makeContribution: { ar: 'قدم مساهمة', en: 'Make a Contribution' },
  enterAmount: { ar: 'أدخل المبلغ', en: 'Enter Amount' },
  paymentMethod: { ar: 'طريقة الدفع', en: 'Payment Method' },
  applePay: { ar: 'Apple Pay', en: 'Apple Pay' },
  mada: { ar: 'مدى', en: 'Mada' },
  visa: { ar: 'فيزا / ماستركارد', en: 'Visa / Mastercard' },
  donateMaterials: { ar: 'تبرع بمواد', en: 'Donate Materials' },
  itemDetails: { ar: 'تفاصيل المادة', en: 'Item Details' },
  category: { ar: 'الفئة', en: 'Category' },
  itemName: { ar: 'اسم المادة', en: 'Item Name' },
  quantity: { ar: 'الكمية', en: 'Quantity' },
  condition: { ar: 'الحالة', en: 'Condition' },
  photos: { ar: 'الصور', en: 'Photos' },
  deliveryMethod: { ar: 'طريقة التوصيل', en: 'Delivery Method' },
  iWillDeliver: { ar: 'سأوصلها بنفسي', en: 'I will deliver' },
  requestPickup: { ar: 'طلب استلام', en: 'Request Pickup' },
  confirmDonation: { ar: 'تأكيد التبرع', en: 'Confirm Donation' },
  updateStatus: { ar: 'تحديث الحالة', en: 'Update Status' },
  drafts: { ar: 'المسودات', en: 'Drafts' },
  lastUpdated: { ar: 'آخر تحديث', en: 'Last updated' },
  projectMilestone: { ar: 'مرحلة المشروع', en: 'Project Milestone' },
  progressEvidence: { ar: 'أدلة التقدم', en: 'Progress Evidence' },
  addMedia: { ar: 'إضافة وسائط', en: 'Add Media' },
  inventoryLog: { ar: 'سجل المواد', en: 'Inventory Log' },
  addItem: { ar: 'إضافة مادة', en: 'Add Item' },
  supervisorRemarks: { ar: 'ملاحظات المشرف', en: 'Supervisor Remarks' },
  postUpdate: { ar: 'نشر التحديث', en: 'Post Update' },
  adminDashboard: { ar: 'لوحة الإدارة', en: 'Admin Dashboard' },
  aiWatchdog: { ar: 'تنبيه الذكاء', en: 'AI Watchdog Insight' },
  alert: { ar: 'تنبيه', en: 'Alert' },
  reviewAnalysis: { ar: 'مراجعة التحليل', en: 'Review Analysis' },
  systemHealth: { ar: 'صحة النظام', en: 'System Health' },
  viewReport: { ar: 'عرض التقرير', en: 'View Report' },
  totalDonations: { ar: 'إجمالي التبرعات', en: 'Total Donations' },
  donationTrends: { ar: 'اتجاهات التبرعات', en: 'Donation Trends' },
  projectOversight: { ar: 'إشراف المشاريع', en: 'Project Oversight' },
  needsApproval: { ar: 'يحتاج موافقة', en: 'Needs Approval' },
  missingSupervisor: { ar: 'يحتاج مشرف', en: 'Missing Supervisor' },
  reviewRequest: { ar: 'مراجعة الطلب', en: 'Review Request' },
  assignStaff: { ar: 'تعيين موظف', en: 'Assign Staff' },
  userManagement: { ar: 'إدارة المستخدمين', en: 'User Management' },
  allUsers: { ar: 'جميع المستخدمين', en: 'All Users' },
  addRole: { ar: 'إضافة دور', en: 'Add Role' },
  approvals: { ar: 'الموافقات', en: 'Approvals' },
  settings: { ar: 'الإعدادات', en: 'Settings' },
  pendingApprovals: { ar: 'موافقات معلقة', en: 'Pending Approvals' },
  userDirectory: { ar: 'دليل المستخدمين', en: 'User Directory' },
  approve: { ar: 'موافقة', en: 'Approve' },
  decline: { ar: 'رفض', en: 'Decline' },
  viewDocuments: { ar: 'عرض المستندات', en: 'View Documents' },
  requesting: { ar: 'يطلب', en: 'Requesting' },
  projectApprovals: { ar: 'موافقات المشاريع', en: 'Project Approvals' },
  pending: { ar: 'معلق', en: 'Pending' },
  approved: { ar: 'معتمد', en: 'Approved' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
  requestsPending: { ar: 'طلبات معلقة', en: 'Requests Pending' },
  sortBy: { ar: 'ترتيب حسب', en: 'Sort by' },
  reviewAssign: { ar: 'مراجعة وتعيين', en: 'Review & Assign' },
  assignSupervisor: { ar: 'تعيين مشرف', en: 'Assign Supervisor' },
  approveAssign: { ar: 'موافقة وتعيين', en: 'Approve & Assign' },
  reject: { ar: 'رفض', en: 'Reject' },
  editProfile: { ar: 'تعديل الملف', en: 'Edit' },
  communityDonor: { ar: 'متبرع مجتمعي', en: 'Community Donor' },
  verifiedMember: { ar: 'عضو موثق', en: 'Verified Member' },
  accountSettings: { ar: 'إعدادات الحساب', en: 'Account Settings' },
  personalInfo: { ar: 'المعلومات الشخصية', en: 'Personal Information' },
  securityPassword: { ar: 'الأمان وكلمة المرور', en: 'Security & Password' },
  paymentMethods: { ar: 'طرق الدفع', en: 'Payment Methods' },
  givenessActivity: { ar: 'نشاط عطاء', en: 'Giveness Activity' },
  donated: { ar: 'تم التبرع', en: 'Donated' },
  logout: { ar: 'تسجيل الخروج', en: 'Logout' },
  login: { ar: 'تسجيل الدخول', en: 'Login' },
  register: { ar: 'إنشاء حساب', en: 'Register' },
  email: { ar: 'البريد الإلكتروني', en: 'Email' },
  password: { ar: 'كلمة المرور', en: 'Password' },
  fullName: { ar: 'الاسم الكامل', en: 'Full Name' },
  donor: { ar: 'متبرع', en: 'Donor' },
  supervisor: { ar: 'مشرف', en: 'Supervisor' },
  admin: { ar: 'مدير', en: 'Admin' },
  sar: { ar: 'ر.س', en: 'SAR' },
  complete: { ar: 'مكتمل', en: 'Complete' },
  updates: { ar: 'التحديثات', en: 'Updates' },
  inventory: { ar: 'المخزون', en: 'Inventory' },
  explore: { ar: 'استكشف', en: 'Explore' },
  users: { ar: 'المستخدمين', en: 'Users' },
};

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
  dir: 'rtl' | 'ltr';
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>('ar');

  const t = (key: string): string => {
    const translation = translations[key];
    if (!translation) return key;
    return translation[lang];
  };

  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}
