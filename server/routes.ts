// ملف المسارات (Routes): يحتوي على جميع نقاط API للمنصة (30+ endpoint)
// الأقسام الرئيسية:
//   - المصادقة: تسجيل دخول، تسجيل جديد، دخول المدير (JWT)
//   - المساجد: جلب وإنشاء
//   - البلاغات: جلب وإنشاء وتحديث الحالة
//   - المشاريع: جلب وإنشاء وتحديث والبحث الجغرافي (Haversine)
//   - التبرعات: جلب وإنشاء مع تحديث تمويل المشروع
//   - التقييمات، الإشعارات، طلبات الترقية
//   - لوحة الإدارة: إحصائيات، مراقبة، أداء المشرفين (محمية بـ JWT)
//   - Gemini AI: تحليل أولوية البلاغات
import type { Express, Request, Response } from "express";
import { type Server } from "http";
import { createHash, randomBytes } from "crypto";
import { storage } from "./storage";
import { registerSchema, loginSchema, updateProfileSchema, adminLoginSchema, insertMosqueSchema, insertReportSchema, insertProjectSchema, insertDonationSchema, insertFeedbackSchema } from "@shared/schema";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { analyzeReportPriority } from "./gemini";

// JWT_SECRET مُشتق من SESSION_SECRET عبر SHA256 لضمان استمراريته عبر عمليات إعادة التشغيل
// إذا لم يُعيَّن SESSION_SECRET: يُولَّد مفتاح عشوائي في الذاكرة (الرموز تنتهي عند إعادة التشغيل)
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  console.warn("[auth] WARNING: SESSION_SECRET is not set. Using a per-process random JWT secret — tokens will be invalidated on restart. Set SESSION_SECRET for stable auth.");
}
const JWT_SECRET = sessionSecret
  ? createHash("sha256").update(sessionSecret + ":jwt-signing-key").digest("hex")
  : randomBytes(32).toString("hex");

// دالة توليد رمز JWT للمستخدم مع صلاحية 7 أيام
function signToken(id: string, role: string): string {
  return jwt.sign({ id, role }, JWT_SECRET, { expiresIn: "7d" });
}

// Middleware للتحقق من صلاحيات المدير: طبقتا تحقق
// 1. التحقق من JWT في Authorization header
// 2. التحقق من قاعدة البيانات (الحساب نشط، الدور مدير)
async function requireAdmin(req: Request, res: Response): Promise<boolean> {
  const auth = req.headers['authorization'];
  if (!auth || !auth.startsWith('Bearer ')) {
    res.status(403).json({ message: "غير مصرح — يجب تسجيل الدخول" });
    return false;
  }
  let decoded: { id: string; role: string };
  try {
    decoded = jwt.verify(auth.slice(7), JWT_SECRET) as { id: string; role: string };
  } catch {
    res.status(403).json({ message: "غير مصرح — جلسة غير صالحة أو منتهية" });
    return false;
  }
  if (decoded.role !== 'admin') {
    res.status(403).json({ message: "غير مصرح — هذه الصفحة للمديرين فقط" });
    return false;
  }
  // التحقق الإضافي من قاعدة البيانات لضمان صحة الحالة الحالية للحساب
  const user = await storage.getUser(decoded.id);
  if (!user || !user.isActive || user.role !== 'admin') {
    res.status(403).json({ message: "غير مصرح — الحساب غير نشط أو الصلاحيات تغيرت" });
    return false;
  }
  return true;
}

// دالة مساعدة: تتحقق من JWT وتعيد بيانات المستخدم المُشفَّرة أو null إن فشل التحقق
// تُستخدم في نقاط الوصول المحمية التي تحتاج تحقق هوية بدون اشتراط دور معين
function decodeToken(req: Request): { id: string; role: string } | null {
  try {
    const auth = req.headers['authorization'];
    if (!auth || !auth.startsWith('Bearer ')) return null;
    return jwt.verify(auth.slice(7), JWT_SECRET) as { id: string; role: string };
  } catch {
    return null;
  }
}

// دالة حساب المسافة بين نقطتين جغرافيتين باستخدام صيغة Haversine
// تُعيد المسافة بالكيلومترات، تُستخدم في ميزة "المشاريع القريبة مني"
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // نصف قطر الأرض بالكيلومترات
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ==================== مسارات المصادقة ====================

  // POST /api/auth/register — تسجيل مستخدم جديد
  // المدخلات: nationalId, firstName, secondName, thirdName, password
  // المخرجات: بيانات المستخدم (بدون كلمة المرور) + رمز JWT
  // الأخطاء: 400 إذا كان رقم الهوية مسجلاً مسبقاً أو البيانات غير صالحة
  app.post("/api/auth/register", async (req, res) => {
    try {
      const result = registerSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const { nationalId, firstName, secondName, thirdName, password } = result.data;

      const existingUser = await storage.getUserByNationalId(nationalId);
      if (existingUser) {
        return res.status(400).json({ message: "رقم الهوية مسجل مسبقاً" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await storage.createUser({
        nationalId,
        firstName,
        secondName,
        thirdName,
        password: hashedPassword,
        role: "user",
        email: null,
        phone: null,
        avatar: null,
        supervisorType: null,
        locationFocus: null,
        isActive: true,
      });

      const { password: _, ...userWithoutPassword } = user;
      const token = signToken(user.id, user.role);
      res.status(201).json({ user: userWithoutPassword, token });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ message: "حدث خطأ في التسجيل" });
    }
  });

  // POST /api/auth/login — تسجيل دخول المستخدم
  // المدخلات: nationalId, password
  // المخرجات: بيانات المستخدم + رمز JWT صالح 7 أيام
  // الأخطاء: 401 إذا كان رقم الهوية غير مسجل أو كلمة المرور خاطئة
  app.post("/api/auth/login", async (req, res) => {
    try {
      const result = loginSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const { nationalId, password } = result.data;

      const user = await storage.getUserByNationalId(nationalId);
      if (!user) {
        return res.status(401).json({ message: "رقم الهوية غير مسجل" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "كلمة المرور غير صحيحة" });
      }

      const { password: _, ...userWithoutPassword } = user;
      const token = signToken(user.id, user.role);
      res.json({ user: userWithoutPassword, token });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "حدث خطأ في تسجيل الدخول" });
    }
  });

  // POST /api/auth/admin-login — دخول المدير بواسطة رمز الوصول السري
  // المدخلات: accessCode (رمز الدخول من ADMIN_ACCESS_CODE أو رقم هوية المدير)
  // المخرجات: بيانات حساب المدير + JWT — يُنشئ حساب المدير تلقائياً إن لم يكن موجوداً
  // الأخطاء: 401 إذا كان الرمز خاطئاً
  app.post("/api/auth/admin-login", async (req, res) => {
    try {
      const result = adminLoginSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const { accessCode } = result.data;
      const validCode = process.env.ADMIN_ACCESS_CODE || "ADMIN2024";

      if (accessCode !== validCode) {
        return res.status(401).json({ message: "رمز الدخول غير صحيح" });
      }

      let adminUser = await storage.getUserByNationalId("1126463478");
      if (!adminUser) {
        const hashedPassword = await bcrypt.hash("1126463478", 10);
        adminUser = await storage.createUser({
          nationalId: "1126463478",
          firstName: "زياد",
          secondName: "المدير",
          thirdName: "الرئيسي",
          password: hashedPassword,
          role: "admin",
          email: null,
          phone: null,
          avatar: null,
          supervisorType: null,
          locationFocus: null,
          isActive: true,
        });
      } else if (adminUser.role !== "admin") {
        adminUser = (await storage.updateUserRole(adminUser.id, "admin")) || adminUser;
      }

      const { password: _, ...userWithoutPassword } = adminUser;
      const token = signToken(adminUser.id, adminUser.role);
      res.json({ user: userWithoutPassword, token });
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ message: "حدث خطأ في دخول المدير" });
    }
  });

  // ==================== مسارات المستخدمين ====================

  // GET /api/users?role=... — جلب جميع المستخدمين أو تصفيتهم حسب الدور
  // المعاملات الاختيارية: role (user / supervisor / admin)
  // المخرجات: قائمة المستخدمين بدون كلمات المرور
  app.get("/api/users", async (req, res) => {
    try {
      const { role } = req.query;
      let usersList;
      if (role && typeof role === "string") {
        usersList = await storage.getUsersByRole(role);
      } else {
        usersList = await storage.getAllUsers();
      }
      const usersWithoutPasswords = usersList.map(({ password, ...user }) => user);
      res.json({ users: usersWithoutPasswords });
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب المستخدمين" });
    }
  });

  // PUT /api/users/:id/change-password — تغيير كلمة مرور المستخدم
  // المدخلات: currentPassword, newPassword
  // المخرجات: رسالة نجاح
  // الأخطاء: 400 إذا كانت كلمة المرور الحالية خاطئة، 404 إذا لم يُوجد المستخدم
  app.put("/api/users/:id/change-password", async (req, res) => {
    try {
      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "كلمة المرور الحالية والجديدة مطلوبة" });
      }

      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: "المستخدم غير موجود" });
      }

      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        return res.status(400).json({ message: "كلمة المرور الحالية غير صحيحة" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await storage.updateUser(id, { password: hashedPassword });

      res.json({ message: "تم تغيير كلمة المرور بنجاح" });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "حدث خطأ في تغيير كلمة المرور" });
    }
  });

  // PUT /api/users/:id/profile — تحديث الملف الشخصي للمستخدم (الاسم، الصورة، البريد، الهاتف)
  // المدخلات: الحقول المُراد تحديثها (يُتحقق منها بـ updateProfileSchema)
  // المخرجات: بيانات المستخدم المُحدّثة بدون كلمة المرور
  app.put("/api/users/:id/profile", async (req, res) => {
    try {
      const { id } = req.params;
      const result = updateProfileSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const user = await storage.updateUser(id, result.data);
      if (!user) {
        return res.status(404).json({ message: "المستخدم غير موجود" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث الملف الشخصي" });
    }
  });

  // PUT /api/users/:id/role — تغيير دور مستخدم (يُستخدم من المدير)
  // المدخلات: role, supervisorType (اختياري)
  // المخرجات: بيانات المستخدم بالدور الجديد
  app.put("/api/users/:id/role", async (req, res) => {
    try {
      const { id } = req.params;
      const { role, supervisorType } = req.body;

      if (!role) {
        return res.status(400).json({ message: "الدور مطلوب" });
      }

      const user = await storage.updateUserRole(id, role, supervisorType);
      if (!user) {
        return res.status(404).json({ message: "المستخدم غير موجود" });
      }

      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Role update error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث الدور" });
    }
  });

  // GET /api/users/:id/report-stats — إحصائيات مستخدم: البلاغات، التبرعات، تاريخ الانضمام
  // يُستخدم في نافذة مراجعة البلاغات لعرض مصداقية مقدّم البلاغ — محمي: للمديرين فقط
  app.get("/api/users/:id/report-stats", async (req, res) => {
    if (!await requireAdmin(req, res)) return;
    try {
      const { id } = req.params;
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: "المستخدم غير موجود" });
      }
      const stats = await storage.getUserReportStats(id);
      res.json({
        name: `${user.firstName} ${user.secondName} ${user.thirdName}`,
        nationalId: user.nationalId,
        phone: user.phone,
        ...stats,
      });
    } catch (error) {
      console.error("Get user report stats error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب إحصائيات المستخدم" });
    }
  });

  // POST /api/users/:id/warn — إرسال تنبيه إداري للمستخدم عبر الإشعارات
  // لا مدخلات مطلوبة — يُنشئ إشعاراً داخلياً للمستخدم تلقائياً
  app.post("/api/users/:id/warn", async (req, res) => {
    try {
      const { id } = req.params;
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: "المستخدم غير موجود" });
      }
      await storage.createNotification({
        userId: id,
        title: "تنبيه إداري",
        titleEn: "Admin Warning",
        message: "لقد تلقيت تنبيهاً من الإدارة. يرجى الالتزام بسياسات المنصة.",
        messageEn: "You have received a warning from the administration. Please comply with platform policies.",
        type: "warning",
      });
      res.json({ message: "تم إرسال التنبيه بنجاح" });
    } catch (error) {
      console.error("Warn user error:", error);
      res.status(500).json({ message: "حدث خطأ في إرسال التنبيه" });
    }
  });

  // PUT /api/users/:id/ban — تعطيل حساب مستخدم (isActive = false)
  // لا يحذف الحساب، فقط يمنعه من تسجيل الدخول
  app.put("/api/users/:id/ban", async (req, res) => {
    try {
      const { id } = req.params;
      const user = await storage.updateUser(id, { isActive: false });
      if (!user) {
        return res.status(404).json({ message: "المستخدم غير موجود" });
      }
      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Ban user error:", error);
      res.status(500).json({ message: "حدث خطأ في حظر المستخدم" });
    }
  });

  // DELETE /api/users/:id — حذف حساب المستخدم نهائياً من قاعدة البيانات
  // الأخطاء: 404 إذا لم يُوجد المستخدم
  app.delete("/api/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteUser(id);
      if (!deleted) {
        return res.status(404).json({ message: "المستخدم غير موجود" });
      }
      res.json({ message: "تم حذف المستخدم بنجاح" });
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ message: "حدث خطأ في حذف المستخدم" });
    }
  });

  // ==================== مسارات المساجد ====================

  // GET /api/mosques — جلب قائمة جميع المساجد المسجلة
  // المخرجات: مصفوفة المساجد مع بياناتها الجغرافية (إحداثيات، موقع)
  app.get("/api/mosques", async (_req, res) => {
    try {
      const mosquesList = await storage.getAllMosques();
      res.json({ mosques: mosquesList });
    } catch (error) {
      console.error("Get mosques error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب المساجد" });
    }
  });

  // POST /api/mosques — إضافة مسجد جديد (يُستخدم في seed وواجهة المدير)
  // المدخلات: name, nameEn, location, lat, lng (يُتحقق منها بـ insertMosqueSchema)
  app.post("/api/mosques", async (req, res) => {
    try {
      const result = insertMosqueSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const mosque = await storage.createMosque(result.data);
      res.status(201).json({ mosque });
    } catch (error) {
      console.error("Create mosque error:", error);
      res.status(500).json({ message: "حدث خطأ في إضافة المسجد" });
    }
  });

  // PUT /api/mosques/:id — تحديث بيانات مسجد موجود
  // المدخلات: الحقول المُراد تحديثها (name, location, lat, lng, إلخ)
  app.put("/api/mosques/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const mosque = await storage.updateMosque(id, req.body);
      if (!mosque) {
        return res.status(404).json({ message: "المسجد غير موجود" });
      }
      res.json({ mosque });
    } catch (error) {
      console.error("Update mosque error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث المسجد" });
    }
  });

  // ==================== مسارات البلاغات ====================

  // GET /api/reports — جلب جميع البلاغات (تُستخدم في لوحة المدير)
  // المخرجات: قائمة البلاغات مرتبة تنازلياً (الأحدث أولاً)
  app.get("/api/reports", async (_req, res) => {
    try {
      const reportsList = await storage.getAllReports();
      res.json({ reports: reportsList });
    } catch (error) {
      console.error("Get reports error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب البلاغات" });
    }
  });

  // GET /api/reports/user/:userId — جلب بلاغات مستخدم معين
  // يُستخدم في الملف الشخصي لعرض سجل البلاغات المُقدَّمة
  app.get("/api/reports/user/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const reportsList = await storage.getReportsByUser(userId);
      res.json({ reports: reportsList });
    } catch (error) {
      console.error("Get user reports error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب بلاغات المستخدم" });
    }
  });

  // POST /api/reports — إنشاء بلاغ جديد (صيانة أو بناء مسجد)
  // المدخلات: userId, mosqueId, title, description, type, issueType, images (base64), estimatedCost
  // المخرجات: بيانات البلاغ المُنشأ بحالة "pending"
  app.post("/api/reports", async (req, res) => {
    try {
      const result = insertReportSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const report = await storage.createReport(result.data);
      res.status(201).json({ report });
    } catch (error) {
      console.error("Create report error:", error);
      res.status(500).json({ message: "حدث خطأ في إنشاء البلاغ" });
    }
  });

  // PUT /api/reports/:id/status — تحديث حالة البلاغ (يُستخدم من المدير عند القبول أو الرفض)
  // المدخلات: status (pending/approved/rejected), adminNotes (اختياري)
  // عند القبول: يُنشئ المدير المشروع بشكل منفصل عبر POST /api/projects
  app.put("/api/reports/:id/status", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, adminNotes } = req.body;

      if (!status) {
        return res.status(400).json({ message: "الحالة مطلوبة" });
      }

      const report = await storage.updateReportStatus(id, status, adminNotes);
      if (!report) {
        return res.status(404).json({ message: "البلاغ غير موجود" });
      }

      res.json({ report });
    } catch (error) {
      console.error("Update report status error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث حالة البلاغ" });
    }
  });

  // ==================== مسارات المشاريع ====================

  // GET /api/projects — جلب جميع المشاريع (تُستخدم في صفحة تصفح المشاريع)
  // المخرجات: قائمة المشاريع مع درجة الأولوية (aiPriorityScore) وتفسير Gemini
  app.get("/api/projects", async (_req, res) => {
    try {
      const projectsList = await storage.getAllProjects();
      res.json({ projects: projectsList });
    } catch (error) {
      console.error("Get projects error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب المشاريع" });
    }
  });

  // GET /api/projects/supervisor/:supervisorId — جلب مشاريع مشرف معين
  // تُستخدم في لوحة المشرف لعرض المشاريع المعيّنة له
  app.get("/api/projects/supervisor/:supervisorId", async (req, res) => {
    try {
      const { supervisorId } = req.params;
      const projectsList = await storage.getProjectsBySupervisor(supervisorId);
      res.json({ projects: projectsList });
    } catch (error) {
      console.error("Get supervisor projects error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب مشاريع المشرف" });
    }
  });

  // GET /api/projects/nearby?lat=X&lng=Y&radius=50 — جلب المشاريع القريبة من موقع المستخدم
  // يستخدم صيغة Haversine لحساب المسافة ويُعيد المشاريع مرتبة من الأقرب إلى الأبعد
  // المعاملات: lat, lng (إلزامي)، radius بالكيلومتر (افتراضي: 50)
  app.get("/api/projects/nearby", async (req, res) => {
    try {
      const { lat, lng, radius = '50' } = req.query;
      const userLat = parseFloat(lat as string);
      const userLng = parseFloat(lng as string);
      const maxRadius = parseFloat(radius as string);

      if (isNaN(userLat) || isNaN(userLng)) {
        return res.status(400).json({ message: "Valid latitude and longitude required" });
      }

      const allProjects = await storage.getAllProjects();

      const projectsWithDistance = allProjects
        .filter(p => p.latitude && p.longitude)
        .map(p => {
          const distance = haversineDistance(userLat, userLng, p.latitude!, p.longitude!);
          return { ...p, distance: Math.round(distance * 10) / 10 };
        })
        .filter(p => p.distance <= maxRadius)
        .sort((a, b) => a.distance - b.distance);

      res.json({ projects: projectsWithDistance });
    } catch (error) {
      res.status(500).json({ message: "Error finding nearby projects" });
    }
  });

  // GET /api/projects/:id — جلب تفاصيل مشروع واحد بمعرّفه
  // المخرجات: بيانات المشروع الكاملة مع aiPriorityScore وaiPriorityExplanation
  app.get("/api/projects/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const project = await storage.getProject(id);
      if (!project) {
        return res.status(404).json({ message: "المشروع غير موجود" });
      }
      res.json({ project });
    } catch (error) {
      console.error("Get project error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب المشروع" });
    }
  });

  // POST /api/projects — إنشاء مشروع جديد (يُستدعى من المدير عند قبول البلاغ)
  // المدخلات: mosqueId, reportId, supervisorId, fundingGoal, aiPriorityScore, aiPriorityExplanation, إلخ
  app.post("/api/projects", async (req, res) => {
    try {
      const result = insertProjectSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const project = await storage.createProject(result.data);
      res.status(201).json({ project });
    } catch (error) {
      console.error("Create project error:", error);
      res.status(500).json({ message: "حدث خطأ في إنشاء المشروع" });
    }
  });

  // PUT /api/projects/:id — تحديث بيانات مشروع (تقدم العمل، صور، ملاحظات)
  // يُستخدم من المشرف لتحديث نسبة الإنجاز وإضافة صور التقدم
  app.put("/api/projects/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const project = await storage.updateProject(id, req.body);
      if (!project) {
        return res.status(404).json({ message: "المشروع غير موجود" });
      }
      res.json({ project });
    } catch (error) {
      console.error("Update project error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث المشروع" });
    }
  });

  // PUT /api/projects/:id/funding — إضافة مبلغ تبرع إلى إجمالي تمويل المشروع
  // المدخلات: amount (رقم موجب)
  // تُستخدم عند إنشاء التبرع لتحديث amountRaised للمشروع
  app.put("/api/projects/:id/funding", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { amount } = req.body;

      if (!amount || typeof amount !== "number" || amount <= 0) {
        return res.status(400).json({ message: "المبلغ غير صالح" });
      }

      const project = await storage.updateProjectFunding(id, amount);
      if (!project) {
        return res.status(404).json({ message: "المشروع غير موجود" });
      }

      res.json({ project });
    } catch (error) {
      console.error("Update project funding error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث التمويل" });
    }
  });

  // ==================== مسارات التبرعات ====================

  // GET /api/donations/user/:userId — جلب سجل تبرعات مستخدم معين
  // يُعرض في صفحة "تبرعاتي" بالترتيب التنازلي
  app.get("/api/donations/user/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const donationsList = await storage.getDonationsByUser(userId);
      res.json({ donations: donationsList });
    } catch (error) {
      console.error("Get user donations error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب تبرعات المستخدم" });
    }
  });

  // GET /api/donations/project/:projectId — جلب تبرعات مشروع معين
  // تُعرض في صفحة تفاصيل المشروع ضمن قائمة المتبرعين
  app.get("/api/donations/project/:projectId", async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const donationsList = await storage.getDonationsByProject(projectId);
      res.json({ donations: donationsList });
    } catch (error) {
      console.error("Get project donations error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب تبرعات المشروع" });
    }
  });

  // POST /api/donations — إنشاء تبرع جديد وتحديث تمويل المشروع تلقائياً
  // المدخلات: userId, projectId, amount, type (financial/volunteer), paymentMethod
  // يُحدّث amountRaised للمشروع إذا كان التبرعُ مالياً ومكتمل الحالة
  app.post("/api/donations", async (req, res) => {
    try {
      const result = insertDonationSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const donation = await storage.createDonation(result.data);

      if (donation.projectId && donation.status === "completed" && donation.type === "financial") {
        await storage.updateProjectFunding(donation.projectId, donation.amount);
      }

      res.status(201).json({ donation });
    } catch (error) {
      console.error("Create donation error:", error);
      res.status(500).json({ message: "حدث خطأ في إنشاء التبرع" });
    }
  });

  // GET /api/donations/user-stats/:userId — إحصائيات تبرعات مستخدم
  // المخرجات: المبلغ الإجمالي، عدد المساجد المدعومة، إجمالي التبرعات، تاريخ آخر تبرع
  app.get("/api/donations/user-stats/:userId", async (req, res) => {
    try {
      const stats = await storage.getUserDonationStats(req.params.userId);
      res.json({ stats });
    } catch (error) {
      console.error("Get user donation stats error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب إحصائيات التبرعات" });
    }
  });

  // GET /api/donations/stats — إحصائيات التبرعات الإجمالية (للوحة الإدارية)
  // المخرجات: إجمالي عدد التبرعات المكتملة ومجموع المبالغ
  app.get("/api/donations/stats", async (_req, res) => {
    try {
      const stats = await storage.getDonationStats();
      res.json({ stats });
    } catch (error) {
      console.error("Get donation stats error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب إحصائيات التبرعات" });
    }
  });

  // GET /api/donations/in-kind/supervisor/:supervisorId — جلب التبرعات العينية لمشاريع مشرف معين
  // يعرض للمشرف جميع التبرعات العينية (غير النقدية) المرتبطة بمشاريعه مع بيانات المتبرع
  // الأمان: يتحقق من JWT ويضمن أن المستدعي هو المشرف نفسه أو مدير
  app.get("/api/donations/in-kind/supervisor/:supervisorId", async (req, res) => {
    const caller = decodeToken(req);
    if (!caller) {
      return res.status(401).json({ message: "غير مصرح — يجب تسجيل الدخول" });
    }
    const { supervisorId } = req.params;
    if (caller.role !== "admin" && caller.id !== supervisorId) {
      return res.status(403).json({ message: "غير مصرح — لا يمكنك الاطلاع على بيانات مشرف آخر" });
    }
    try {
      const inKindList = await storage.getInKindDonationsBySupervisor(supervisorId);
      res.json({ donations: inKindList });
    } catch (error) {
      console.error("Get in-kind donations error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب التبرعات العينية" });
    }
  });

  // ==================== مسارات التقييمات ====================

  // GET /api/feedback/project/:projectId — جلب تقييمات ومراجعات مشروع معين
  app.get("/api/feedback/project/:projectId", async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const feedbackList = await storage.getFeedbackByProject(projectId);
      res.json({ feedback: feedbackList });
    } catch (error) {
      console.error("Get project feedback error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب التقييمات" });
    }
  });

  // POST /api/feedback — إضافة تقييم جديد لمشروع (تقييم نجمي + تعليق نصي)
  // المدخلات: userId, projectId, rating (1-5), comment
  app.post("/api/feedback", async (req, res) => {
    try {
      const result = insertFeedbackSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const fb = await storage.createFeedback(result.data);
      res.status(201).json({ feedback: fb });
    } catch (error) {
      console.error("Create feedback error:", error);
      res.status(500).json({ message: "حدث خطأ في إنشاء التقييم" });
    }
  });

  // ==================== مسارات الإشعارات ====================

  // GET /api/notifications/user/:userId — جلب إشعارات مستخدم (مقروءة وغير مقروءة)
  // تُعرض في قائمة الإشعارات مرتبة من الأحدث إلى الأقدم
  app.get("/api/notifications/user/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const notificationsList = await storage.getNotificationsByUser(userId);
      res.json({ notifications: notificationsList });
    } catch (error) {
      console.error("Get notifications error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب الإشعارات" });
    }
  });

  // POST /api/notifications/:id/read — تحديد إشعار واحد كمقروء
  app.post("/api/notifications/:id/read", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const notification = await storage.markNotificationRead(id);
      if (!notification) {
        return res.status(404).json({ message: "الإشعار غير موجود" });
      }
      res.json({ notification });
    } catch (error) {
      console.error("Mark notification read error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث الإشعار" });
    }
  });

  // POST /api/notifications/user/:userId/read-all — تحديد جميع إشعارات المستخدم كمقروءة دفعةً واحدة
  app.post("/api/notifications/user/:userId/read-all", async (req, res) => {
    try {
      const { userId } = req.params;
      await storage.markAllNotificationsRead(userId);
      res.json({ message: "تم تحديث جميع الإشعارات" });
    } catch (error) {
      console.error("Mark all notifications read error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث الإشعارات" });
    }
  });

  // POST /api/notifications — إنشاء إشعار جديد لمستخدم (يُستخدم عند قبول/رفض البلاغات)
  // المدخلات: userId, title, titleEn, message, messageEn, type
  app.post("/api/notifications", async (req, res) => {
    try {
      const { userId, title, titleEn, message, messageEn, type } = req.body;
      if (!userId || !title || !message) {
        return res.status(400).json({ message: "البيانات المطلوبة غير مكتملة" });
      }
      const notification = await storage.createNotification({ userId, title, titleEn, message, messageEn, type });
      res.status(201).json({ notification });
    } catch (error) {
      console.error("Create notification error:", error);
      res.status(500).json({ message: "حدث خطأ في إنشاء الإشعار" });
    }
  });

  // ==================== مسارات طلبات الترقية ====================

  // POST /api/promotion-requests — تقديم طلب ترقية من user إلى supervisor
  // المدخلات: userId, reason (سبب طلب الترقية)
  // الأخطاء: 400 إذا كان لدى المستخدم طلب معلق بالفعل
  app.post("/api/promotion-requests", async (req, res) => {
    try {
      const { userId, reason } = req.body;
      if (!userId) {
        return res.status(400).json({ message: "معرف المستخدم مطلوب" });
      }
      const existing = await storage.getPromotionRequestByUser(userId);
      if (existing) {
        return res.status(400).json({ message: "لديك طلب ترقية معلق بالفعل" });
      }
      const request = await storage.createPromotionRequest({ userId, reason, status: "pending" });
      res.status(201).json({ request });
    } catch (error) {
      console.error("Create promotion request error:", error);
      res.status(500).json({ message: "حدث خطأ في إنشاء طلب الترقية" });
    }
  });

  // GET /api/promotion-requests — جلب جميع طلبات الترقية (تُستخدم في لوحة المدير)
  // تُعيد الطلبات مع بيانات المستخدم مقدّم الطلب (بدون كلمة المرور)
  app.get("/api/promotion-requests", async (_req, res) => {
    try {
      const requests = await storage.getPromotionRequests();
      const requestsWithUsers = await Promise.all(
        requests.map(async (r) => {
          const user = await storage.getUser(r.userId);
          const { password: _, ...userWithoutPassword } = user || {} as any;
          return { ...r, user: userWithoutPassword };
        })
      );
      res.json({ requests: requestsWithUsers });
    } catch (error) {
      console.error("Get promotion requests error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب طلبات الترقية" });
    }
  });

  // GET /api/promotion-requests/user/:userId — جلب طلب الترقية المعلق لمستخدم معين
  // يُستخدم في صفحة الملف الشخصي لمعرفة حالة الطلب السابق
  app.get("/api/promotion-requests/user/:userId", async (req, res) => {
    try {
      const request = await storage.getPromotionRequestByUser(req.params.userId);
      res.json({ request: request || null });
    } catch (error) {
      console.error("Get user promotion request error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب طلب الترقية" });
    }
  });

  // PUT /api/promotion-requests/:id — المدير يقبل أو يرفض طلب الترقية
  // المدخلات: status (approved/rejected), adminNotes (اختياري)
  // عند القبول: يُحدّث دور المستخدم إلى supervisor تلقائياً
  app.put("/api/promotion-requests/:id", async (req, res) => {
    try {
      const { status, adminNotes } = req.body;
      const id = parseInt(req.params.id);
      const request = await storage.updatePromotionRequest(id, { status, adminNotes });
      if (!request) {
        return res.status(404).json({ message: "الطلب غير موجود" });
      }
      if (status === "approved") {
        await storage.updateUserRole(request.userId, "supervisor");
      }
      res.json({ request });
    } catch (error) {
      console.error("Update promotion request error:", error);
      res.status(500).json({ message: "حدث خطأ في تحديث طلب الترقية" });
    }
  });


  // ==================== مسار تحليل الأولوية بالذكاء الاصطناعي ====================

  // POST /api/ai/priority-score — تحليل أولوية البلاغ باستخدام Gemini 2.5 Flash
  // المدخلات: type, issueType, description, location, createdAt, estimatedCost, images (base64 array)
  // المخرجات: score (0-100)، explanation (تفسير عربي)، priority (low/medium/high/critical)، source (gemini/fallback)
  // يرجع إلى الخوارزمية الاحتياطية تلقائياً عند تعذّر الاتصال بـ Gemini
  app.post("/api/ai/priority-score", async (req, res) => {
    try {
      const { type, issueType, description, location, createdAt, estimatedCost, images } = req.body;

      const result = await analyzeReportPriority({
        type,
        issueType,
        description,
        location,
        createdAt,
        estimatedCost: estimatedCost ? parseFloat(estimatedCost) : undefined,
        images: Array.isArray(images) ? images : [],
      });

      let priority = 'low';
      if (result.score >= 70) priority = 'critical';
      else if (result.score >= 50) priority = 'high';
      else if (result.score >= 30) priority = 'medium';

      res.json({
        score: result.score,
        explanation: result.explanation,
        priority,
        source: result.source,
      });
    } catch (error) {
      res.status(500).json({ message: "Error calculating priority" });
    }
  });

  // ==================== مسارات الإدارة (محمية بـ JWT) ====================

  // GET /api/admin/stats — إحصائيات لوحة الإدارة الإجمالية
  // مطلوب: رمز JWT للمدير في Authorization header
  // المخرجات: totalUsers, totalProjects, totalDonations, totalDonationAmount, totalReports, totalMosques
  app.get("/api/admin/stats", async (req, res) => {
    if (!await requireAdmin(req, res)) return;
    try {
      const stats = await storage.getAdminStats();
      res.json({ stats });
    } catch (error) {
      console.error("Get admin stats error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب الإحصائيات" });
    }
  });

  // GET /api/admin/monitoring-stats — إحصائيات لوحة المراقبة التفصيلية
  // مطلوب: JWT للمدير
  // المخرجات: البلاغات حسب الحالة، المشاريع حسب المنطقة، المساجد حسب المنطقة
  app.get("/api/admin/monitoring-stats", async (req, res) => {
    if (!await requireAdmin(req, res)) return;
    try {
      const stats = await storage.getMonitoringStats();
      res.json({ stats });
    } catch (error) {
      console.error("Get monitoring stats error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب إحصائيات المراقبة" });
    }
  });

  // GET /api/admin/supervisor-performance — بيانات أداء المشرفين للجدول في لوحة المراقبة
  // مطلوب: JWT للمدير
  // المخرجات: لكل مشرف: عدد المشاريع، معدل الإنجاز، متوسط أيام الاستجابة
  app.get("/api/admin/supervisor-performance", async (req, res) => {
    if (!await requireAdmin(req, res)) return;
    try {
      const performance = await storage.getSupervisorPerformance();
      res.json({ performance });
    } catch (error) {
      console.error("Get supervisor performance error:", error);
      res.status(500).json({ message: "حدث خطأ في جلب بيانات الأداء" });
    }
  });

  // POST /api/seed — بذر قاعدة البيانات ببيانات أولية (5 مساجد، 4 مشاريع، 4 مستخدمين)
  // يُستخدم في بيئة التطوير فقط — يُحمّل ملف seed.ts ويُنفّذه
  app.post("/api/seed", async (req, res) => {
    try {
      const { seedDatabase } = await import("./seed");
      const result = await seedDatabase();
      res.json(result);
    } catch (error) {
      console.error("Seed error:", error);
      res.status(500).json({ message: "Error seeding database" });
    }
  });

  return httpServer;
}
