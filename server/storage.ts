// طبقة التخزين (Storage Layer): واجهة وتنفيذ جميع عمليات قاعدة البيانات
// تُفصل منطق الأعمال عن Drizzle ORM وتُوفر واجهة موحدة لكل العمليات
// DatabaseStorage: التنفيذ الحقيقي باستخدام PostgreSQL + Drizzle
import {
  type User, type InsertUser,
  type Mosque, type InsertMosque,
  type Report, type InsertReport,
  type Project, type InsertProject,
  type Donation, type InsertDonation,
  type Feedback, type InsertFeedback,
  type Notification, type InsertNotification,
  type PromotionRequest, type InsertPromotionRequest,
  users, mosques, reports, projects, donations, feedback, notifications, promotionRequests,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, count, sum, avg, inArray } from "drizzle-orm";

// واجهة IStorage: تُعرّف جميع العمليات المتاحة لكل كيان في المنصة
// كل دالة مُعرَّفة بنوعها وما تُعيده من Promise
export interface IStorage {
  // عمليات المستخدمين
  getUser(id: string): Promise<User | undefined>;
  getUserByNationalId(nationalId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getUsersByRole(role: string): Promise<User[]>;
  updateUserRole(id: string, role: string, supervisorType?: string | null): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getUserReportStats(userId: string): Promise<{ totalReports: number; totalDonations: number; totalDonationAmount: number; joinDate: string | null }>;

  // Mosques
  getMosque(id: number): Promise<Mosque | undefined>;
  getAllMosques(): Promise<Mosque[]>;
  createMosque(mosque: InsertMosque): Promise<Mosque>;
  updateMosque(id: number, data: Partial<Mosque>): Promise<Mosque | undefined>;

  // Reports
  getReport(id: number): Promise<Report | undefined>;
  getAllReports(): Promise<Report[]>;
  getReportsByUser(userId: string): Promise<Report[]>;
  createReport(report: InsertReport): Promise<Report>;
  updateReportStatus(id: number, status: string, adminNotes?: string): Promise<Report | undefined>;

  // Projects
  getProject(id: number): Promise<Project | undefined>;
  getAllProjects(): Promise<Project[]>;
  getProjectsBySupervisor(supervisorId: string): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, data: Partial<Project>): Promise<Project | undefined>;
  updateProjectFunding(id: number, amount: number): Promise<Project | undefined>;

  // Donations
  getDonation(id: number): Promise<Donation | undefined>;
  getDonationsByUser(userId: string): Promise<Donation[]>;
  getDonationsByProject(projectId: number): Promise<Donation[]>;
  createDonation(donation: InsertDonation): Promise<Donation>;
  getDonationStats(): Promise<{ totalDonations: number; totalAmount: number }>;
  getUserDonationStats(userId: string): Promise<{ totalAmount: number; mosquesHelped: number; totalDonations: number; lastDonationDate: string | null }>;
  getInKindDonationsBySupervisor(supervisorId: string): Promise<{ id: number; projectId: number | null; projectTitle: string; donorName: string; contactPhone: string | null; inKindDetails: string | null; createdAt: Date }[]>;

  // Feedback
  getFeedbackByProject(projectId: number): Promise<Feedback[]>;
  createFeedback(fb: InsertFeedback): Promise<Feedback>;

  // Notifications
  getNotificationsByUser(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number): Promise<Notification | undefined>;
  markAllNotificationsRead(userId: string): Promise<void>;

  // Promotion Requests
  createPromotionRequest(request: InsertPromotionRequest): Promise<PromotionRequest>;
  getPromotionRequests(): Promise<PromotionRequest[]>;
  getPromotionRequestByUser(userId: string): Promise<PromotionRequest | undefined>;
  updatePromotionRequest(id: number, data: Partial<PromotionRequest>): Promise<PromotionRequest | undefined>;

  // Admin stats
  getAdminStats(): Promise<{
    totalUsers: number;
    totalProjects: number;
    totalDonations: number;
    totalDonationAmount: number;
    totalReports: number;
    totalMosques: number;
  }>;

  // Monitoring
  getMonitoringStats(): Promise<{
    totalDonationAmount: number;
    totalDonations: number;
    reportsByStatus: { pending: number; approved: number; rejected: number };
    projectsByLocation: { location: string; count: number; avgProgress: number; fundingGoal: number; amountRaised: number }[];
    mosquesByLocation: { location: string; count: number }[];
    totalProjects: number;
    completedProjects: number;
    activeProjects: number;
    pendingProjects: number;
    totalMosques: number;
  }>;

  getSupervisorPerformance(): Promise<{
    id: string;
    name: string;
    supervisorType: string | null;
    totalProjects: number;
    completedProjects: number;
    completionRate: number;
    avgResponseDays: number | null;
  }[]>;
}

// تنفيذ واجهة التخزين باستخدام Drizzle ORM وقاعدة بيانات PostgreSQL
export class DatabaseStorage implements IStorage {

  // ===== عمليات المستخدمين =====

  // جلب مستخدم واحد بمعرّفه الفريد (UUID)
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  // جلب مستخدم بواسطة رقم الهوية الوطنية (يُستخدم في تسجيل الدخول)
  async getUserByNationalId(nationalId: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.nationalId, nationalId));
    return result[0];
  }

  // إنشاء مستخدم جديد في قاعدة البيانات وإعادة السجل كاملاً
  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  // تحديث بيانات جزئية للمستخدم (الملف الشخصي، كلمة المرور، الحالة)
  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const result = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return result[0];
  }

  // جلب جميع المستخدمين مرتبين تنازلياً حسب تاريخ الإنشاء
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // جلب المستخدمين بحسب الدور (user / supervisor / admin)
  async getUsersByRole(role: string): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, role)).orderBy(desc(users.createdAt));
  }

  // تحديث دور المستخدم ونوع الإشراف (مثلاً: ترقية من user إلى supervisor)
  async updateUserRole(id: string, role: string, supervisorType?: string | null): Promise<User | undefined> {
    const result = await db.update(users).set({ role, supervisorType: supervisorType ?? null }).where(eq(users.id, id)).returning();
    return result[0];
  }

  // حذف مستخدم نهائياً من قاعدة البيانات، يُعيد true إذا نجح الحذف
  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  // جلب إحصائيات مستخدم: عدد بلاغاته، تبرعاته، إجمالي مبالغ التبرع، وتاريخ الانضمام
  async getUserReportStats(userId: string): Promise<{ totalReports: number; totalDonations: number; totalDonationAmount: number; joinDate: string | null }> {
    const reportCount = await db.select({ count: count() }).from(reports).where(eq(reports.userId, userId));
    const donationCount = await db.select({ count: count(), total: sum(donations.amount) }).from(donations).where(eq(donations.userId, userId));
    const user = await this.getUser(userId);
    return {
      totalReports: reportCount[0]?.count || 0,
      totalDonations: donationCount[0]?.count || 0,
      totalDonationAmount: Number(donationCount[0]?.total) || 0,
      joinDate: user?.createdAt ? user.createdAt.toISOString() : null,
    };
  }

  // ===== عمليات المساجد =====

  // جلب مسجد واحد بمعرّفه الرقمي
  async getMosque(id: number): Promise<Mosque | undefined> {
    const result = await db.select().from(mosques).where(eq(mosques.id, id));
    return result[0];
  }

  // جلب جميع المساجد مرتبة تنازلياً حسب تاريخ الإضافة
  async getAllMosques(): Promise<Mosque[]> {
    return await db.select().from(mosques).orderBy(desc(mosques.createdAt));
  }

  // إضافة مسجد جديد إلى قاعدة البيانات
  async createMosque(mosque: InsertMosque): Promise<Mosque> {
    const result = await db.insert(mosques).values(mosque).returning();
    return result[0];
  }

  // تحديث بيانات مسجد موجود (الاسم، الموقع، الإحداثيات)
  async updateMosque(id: number, data: Partial<Mosque>): Promise<Mosque | undefined> {
    const result = await db.update(mosques).set(data).where(eq(mosques.id, id)).returning();
    return result[0];
  }

  // ===== عمليات البلاغات =====

  // جلب بلاغ واحد بمعرّفه الرقمي
  async getReport(id: number): Promise<Report | undefined> {
    const result = await db.select().from(reports).where(eq(reports.id, id));
    return result[0];
  }

  // جلب جميع البلاغات مرتبة تنازلياً (تُستخدم في لوحة المدير)
  async getAllReports(): Promise<Report[]> {
    return await db.select().from(reports).orderBy(desc(reports.createdAt));
  }

  // جلب بلاغات مستخدم معين (لعرضها في ملفه الشخصي)
  async getReportsByUser(userId: string): Promise<Report[]> {
    return await db.select().from(reports).where(eq(reports.userId, userId)).orderBy(desc(reports.createdAt));
  }

  // إنشاء بلاغ جديد من قِبل المستخدم (صيانة أو بناء مسجد)
  async createReport(report: InsertReport): Promise<Report> {
    const result = await db.insert(reports).values(report).returning();
    return result[0];
  }

  // تحديث حالة البلاغ: pending → approved / rejected مع ملاحظات المدير الاختيارية
  async updateReportStatus(id: number, status: string, adminNotes?: string): Promise<Report | undefined> {
    const updateData: Partial<Report> = { status };
    if (adminNotes !== undefined) {
      updateData.adminNotes = adminNotes;
    }
    const result = await db.update(reports).set(updateData).where(eq(reports.id, id)).returning();
    return result[0];
  }

  // ===== عمليات المشاريع =====

  // جلب مشروع واحد بمعرّفه الرقمي
  async getProject(id: number): Promise<Project | undefined> {
    const result = await db.select().from(projects).where(eq(projects.id, id));
    return result[0];
  }

  // جلب جميع المشاريع مرتبة تنازلياً حسب تاريخ الإنشاء
  async getAllProjects(): Promise<Project[]> {
    return await db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  // جلب مشاريع مشرف معين (تُستخدم في لوحة المشرف)
  async getProjectsBySupervisor(supervisorId: string): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.supervisorId, supervisorId)).orderBy(desc(projects.createdAt));
  }

  // إنشاء مشروع جديد عند قبول المدير لبلاغ (مع درجة الأولوية من Gemini)
  async createProject(project: InsertProject): Promise<Project> {
    const result = await db.insert(projects).values(project).returning();
    return result[0];
  }

  // تحديث بيانات المشروع (التقدم، الحالة، الصور) مع تحديث updatedAt تلقائياً
  async updateProject(id: number, data: Partial<Project>): Promise<Project | undefined> {
    const result = await db.update(projects).set({ ...data, updatedAt: new Date() }).where(eq(projects.id, id)).returning();
    return result[0];
  }

  // إضافة مبلغ تبرع إلى amountRaised للمشروع باستخدام SQL الإضافي الآمن (يتجنب race conditions)
  async updateProjectFunding(id: number, amount: number): Promise<Project | undefined> {
    const result = await db.update(projects)
      .set({
        amountRaised: sql`${projects.amountRaised} + ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();
    return result[0];
  }

  // ===== عمليات التبرعات =====

  // جلب تبرع واحد بمعرّفه الرقمي
  async getDonation(id: number): Promise<Donation | undefined> {
    const result = await db.select().from(donations).where(eq(donations.id, id));
    return result[0];
  }

  // جلب جميع تبرعات مستخدم (لعرضها في سجل التبرعات الشخصي)
  async getDonationsByUser(userId: string): Promise<Donation[]> {
    return await db.select().from(donations).where(eq(donations.userId, userId)).orderBy(desc(donations.createdAt));
  }

  // جلب جميع التبرعات المرتبطة بمشروع معين
  async getDonationsByProject(projectId: number): Promise<Donation[]> {
    return await db.select().from(donations).where(eq(donations.projectId, projectId)).orderBy(desc(donations.createdAt));
  }

  // إنشاء تبرع جديد في قاعدة البيانات (يتبعه تحديث تمويل المشروع في الـ route)
  async createDonation(donation: InsertDonation): Promise<Donation> {
    const result = await db.insert(donations).values(donation).returning();
    return result[0];
  }

  // إحصائيات التبرعات الإجمالية: يحسب فقط التبرعات ذات حالة "completed"
  async getDonationStats(): Promise<{ totalDonations: number; totalAmount: number }> {
    const statsResult = await db.select({
      totalDonations: count(donations.id),
      totalAmount: sum(donations.amount),
    }).from(donations).where(eq(donations.status, "completed"));
    return {
      totalDonations: statsResult[0]?.totalDonations ?? 0,
      totalAmount: Number(statsResult[0]?.totalAmount ?? 0),
    };
  }

  // جلب التبرعات العينية لمشاريع مشرف معين مع بيانات المتبرع واسم المشروع
  async getInKindDonationsBySupervisor(supervisorId: string): Promise<{ id: number; projectId: number | null; projectTitle: string; donorName: string; contactPhone: string | null; inKindDetails: string | null; createdAt: Date }[]> {
    // استعلام واحد بالـ JOIN يربط: التبرعات ← المشاريع ← المستخدمين
    // مرشَّح على: نوع التبرع عيني + supervisorId للمشاريع
    const rows = await db
      .select({
        id: donations.id,
        projectId: donations.projectId,
        projectTitle: projects.title,
        donorFirstName: users.firstName,
        donorSecondName: users.secondName,
        donorThirdName: users.thirdName,
        contactPhone: donations.contactPhone,
        inKindDetails: donations.inKindDetails,
        createdAt: donations.createdAt,
      })
      .from(donations)
      .innerJoin(projects, eq(donations.projectId, projects.id))
      .leftJoin(users, eq(donations.userId, users.id))
      .where(and(
        eq(donations.type, 'in_kind'),
        eq(projects.supervisorId, supervisorId),
      ))
      .orderBy(desc(donations.createdAt));

    return rows.map(r => ({
      id: r.id,
      projectId: r.projectId,
      projectTitle: r.projectTitle || `مشروع #${r.projectId}`,
      donorName: r.donorFirstName
        ? `${r.donorFirstName} ${r.donorSecondName} ${r.donorThirdName}`.trim()
        : 'مجهول',
      contactPhone: r.contactPhone,
      inKindDetails: r.inKindDetails,
      createdAt: r.createdAt,
    }));
  }

  // إحصائيات تبرعات مستخدم: المبلغ الإجمالي، عدد المساجد المستفيدة، تاريخ آخر تبرع
  // يحسب عدد المساجد الفريدة من خلال المشاريع المتبرع لها
  async getUserDonationStats(userId: string): Promise<{ totalAmount: number; mosquesHelped: number; totalDonations: number; lastDonationDate: string | null }> {
    const userDonations = await db.select().from(donations).where(and(eq(donations.userId, userId), eq(donations.status, "completed"))).orderBy(desc(donations.createdAt));
    const totalAmount = userDonations.reduce((s, d) => s + d.amount, 0);
    const uniqueMosqueIds = new Set<number>();
    for (const d of userDonations) {
      if (d.projectId) {
        const proj = await db.select({ mosqueId: projects.mosqueId }).from(projects).where(eq(projects.id, d.projectId));
        if (proj[0]?.mosqueId) uniqueMosqueIds.add(proj[0].mosqueId);
      }
    }
    return {
      totalAmount,
      mosquesHelped: uniqueMosqueIds.size,
      totalDonations: userDonations.length,
      lastDonationDate: userDonations[0]?.createdAt?.toISOString() || null,
    };
  }

  // ===== عمليات التقييمات =====

  // جلب تقييمات مشروع معين مرتبة تنازلياً
  async getFeedbackByProject(projectId: number): Promise<Feedback[]> {
    return await db.select().from(feedback).where(eq(feedback.projectId, projectId)).orderBy(desc(feedback.createdAt));
  }

  // إنشاء تقييم جديد لمشروع (التقييم النجمي والتعليق)
  async createFeedback(fb: InsertFeedback): Promise<Feedback> {
    const result = await db.insert(feedback).values(fb).returning();
    return result[0];
  }

  // ===== عمليات الإشعارات =====

  // جلب إشعارات مستخدم مرتبة تنازلياً (الأحدث أولاً)
  async getNotificationsByUser(userId: string): Promise<Notification[]> {
    return await db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  }

  // إنشاء إشعار جديد لمستخدم (يُستخدم عند قبول/رفض البلاغات والتنبيهات الإدارية)
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const result = await db.insert(notifications).values(notification).returning();
    return result[0];
  }

  // تحديث إشعار واحد إلى حالة "مقروء"
  async markNotificationRead(id: number): Promise<Notification | undefined> {
    const result = await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id)).returning();
    return result[0];
  }

  // تحديث جميع إشعارات مستخدم إلى "مقروءة" دفعةً واحدة
  async markAllNotificationsRead(userId: string): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, userId));
  }

  // ===== عمليات طلبات الترقية =====

  // إنشاء طلب ترقية جديد (من user إلى supervisor) مع سبب الطلب
  async createPromotionRequest(request: InsertPromotionRequest): Promise<PromotionRequest> {
    const result = await db.insert(promotionRequests).values(request).returning();
    return result[0];
  }

  // جلب جميع طلبات الترقية (تُعرض في لوحة المدير)
  async getPromotionRequests(): Promise<PromotionRequest[]> {
    return await db.select().from(promotionRequests).orderBy(desc(promotionRequests.createdAt));
  }

  // جلب طلب الترقية المعلق لمستخدم معين (pending فقط - يُستخدم للتحقق من عدم التكرار)
  async getPromotionRequestByUser(userId: string): Promise<PromotionRequest | undefined> {
    const result = await db.select().from(promotionRequests).where(and(eq(promotionRequests.userId, userId), eq(promotionRequests.status, "pending")));
    return result[0];
  }

  // تحديث حالة طلب الترقية: pending → approved / rejected مع ملاحظات المدير
  async updatePromotionRequest(id: number, data: Partial<PromotionRequest>): Promise<PromotionRequest | undefined> {
    const result = await db.update(promotionRequests).set(data).where(eq(promotionRequests.id, id)).returning();
    return result[0];
  }

  // ===== إحصائيات لوحة الإدارة =====

  // جلب الإحصائيات الإجمالية للمدير: عدد المستخدمين، المشاريع، التبرعات، البلاغات، المساجد
  async getAdminStats(): Promise<{
    totalUsers: number;
    totalProjects: number;
    totalDonations: number;
    totalDonationAmount: number;
    totalReports: number;
    totalMosques: number;
  }> {
    const [userCount] = await db.select({ count: count(users.id) }).from(users);
    const [projectCount] = await db.select({ count: count(projects.id) }).from(projects);
    const [reportCount] = await db.select({ count: count(reports.id) }).from(reports);
    const [mosqueCount] = await db.select({ count: count(mosques.id) }).from(mosques);
    const donationStats = await this.getDonationStats();

    return {
      totalUsers: userCount?.count ?? 0,
      totalProjects: projectCount?.count ?? 0,
      totalDonations: donationStats.totalDonations,
      totalDonationAmount: donationStats.totalAmount,
      totalReports: reportCount?.count ?? 0,
      totalMosques: mosqueCount?.count ?? 0,
    };
  }

  async getMonitoringStats(): Promise<{
    totalDonationAmount: number;
    totalDonations: number;
    reportsByStatus: { pending: number; approved: number; rejected: number };
    projectsByLocation: { location: string; count: number; avgProgress: number; fundingGoal: number; amountRaised: number }[];
    mosquesByLocation: { location: string; count: number }[];
    totalProjects: number;
    completedProjects: number;
    activeProjects: number;
    pendingProjects: number;
    totalMosques: number;
  }> {
    const donationStats = await this.getDonationStats();
    const allReports = await db.select().from(reports);
    const allProjects = await db.select().from(projects);
    const allMosques = await db.select().from(mosques);
    const [mosqueCount] = await db.select({ count: count(mosques.id) }).from(mosques);

    const reportsByStatus = {
      pending: allReports.filter(r => r.status === 'pending').length,
      approved: allReports.filter(r => r.status === 'approved').length,
      rejected: allReports.filter(r => r.status === 'rejected').length,
    };

    const locationMap: Record<string, { count: number; totalProgress: number; fundingGoal: number; amountRaised: number }> = {};
    for (const p of allProjects) {
      const loc = p.location || 'أبها';
      if (!locationMap[loc]) locationMap[loc] = { count: 0, totalProgress: 0, fundingGoal: 0, amountRaised: 0 };
      locationMap[loc].count++;
      locationMap[loc].totalProgress += p.progress;
      locationMap[loc].fundingGoal += p.fundingGoal;
      locationMap[loc].amountRaised += p.amountRaised;
    }
    const projectsByLocation = Object.entries(locationMap).map(([location, data]) => ({
      location,
      count: data.count,
      avgProgress: data.count > 0 ? Math.round(data.totalProgress / data.count) : 0,
      fundingGoal: data.fundingGoal,
      amountRaised: data.amountRaised,
    }));

    const mosqueLocationMap: Record<string, number> = {};
    for (const m of allMosques) {
      const loc = m.location || 'أبها';
      mosqueLocationMap[loc] = (mosqueLocationMap[loc] || 0) + 1;
    }
    const mosquesByLocation = Object.entries(mosqueLocationMap).map(([location, count]) => ({ location, count }));

    return {
      totalDonationAmount: donationStats.totalAmount,
      totalDonations: donationStats.totalDonations,
      reportsByStatus,
      projectsByLocation,
      mosquesByLocation,
      totalProjects: allProjects.length,
      completedProjects: allProjects.filter(p => p.progress === 100).length,
      activeProjects: allProjects.filter(p => p.progress > 0 && p.progress < 100).length,
      pendingProjects: allProjects.filter(p => p.progress === 0).length,
      totalMosques: mosqueCount?.count ?? 0,
    };
  }

  async getSupervisorPerformance(): Promise<{
    id: string;
    name: string;
    supervisorType: string | null;
    totalProjects: number;
    completedProjects: number;
    completionRate: number;
    avgResponseDays: number | null;
  }[]> {
    const supervisors = await db.select().from(users).where(eq(users.role, 'supervisor'));
    const allProjects = await db.select().from(projects);
    const allReports = await db.select().from(reports);

    return supervisors.map(sup => {
      const supProjects = allProjects.filter(p => p.supervisorId === sup.id);
      const completedCount = supProjects.filter(p => p.progress === 100).length;

      const responseTimes: number[] = [];
      for (const proj of supProjects) {
        if (proj.reportId) {
          const report = allReports.find(r => r.id === proj.reportId);
          if (report) {
            const diffDays = (new Date(proj.createdAt).getTime() - new Date(report.createdAt).getTime()) / (1000 * 60 * 60 * 24);
            if (diffDays >= 0) responseTimes.push(diffDays);
          }
        }
      }
      const avgResponseDays = responseTimes.length > 0
        ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
        : null;

      return {
        id: sup.id,
        name: `${sup.firstName} ${sup.secondName}`,
        supervisorType: sup.supervisorType ?? null,
        totalProjects: supProjects.length,
        completedProjects: completedCount,
        completionRate: supProjects.length > 0 ? Math.round((completedCount / supProjects.length) * 100) : 0,
        avgResponseDays,
      };
    });
  }
}

export const storage = new DatabaseStorage();
