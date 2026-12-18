// مخطط قاعدة البيانات الكامل للمشروع باستخدام Drizzle ORM
// يحتوي على تعريف جميع الجداول وأنواع البيانات وأنماط التحقق (Zod)
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, serial, timestamp, boolean, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// جدول المستخدمين: يخزن بيانات جميع المستخدمين (متبرع، مشرف، مدير)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),  // معرّف UUID يولّد تلقائياً
  nationalId: varchar("national_id", { length: 10 }).notNull().unique(),  // رقم الهوية الوطنية (10 أرقام، فريد)
  firstName: text("first_name").notNull(),    // الاسم الأول
  secondName: text("second_name").notNull(),  // اسم الأب
  thirdName: text("third_name").notNull(),    // اسم العائلة
  password: text("password").notNull(),       // كلمة المرور (مشفرة bcrypt)
  role: varchar("role", { length: 20 }).notNull().default("user"),  // الدور: user / supervisor / admin
  supervisorType: varchar("supervisor_type", { length: 30 }),  // نوع المشرف: construction / maintenance
  email: text("email"),
  phone: text("phone"),
  avatar: text("avatar"),         // صورة الملف الشخصي (base64 أو رابط)
  locationFocus: text("location_focus"),  // المنطقة الجغرافية التي يركّز عليها المشرف
  isActive: boolean("is_active").notNull().default(true),  // هل الحساب نشط؟
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// جدول المساجد: يخزن بيانات المساجد المسجلة في المنصة
export const mosques = pgTable("mosques", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),        // اسم المسجد بالعربية
  nameEn: text("name_en"),            // اسم المسجد بالإنجليزية
  location: text("location").notNull(), // موقع المسجد النصي بالعربية
  locationEn: text("location_en"),    // موقع المسجد بالإنجليزية
  latitude: doublePrecision("latitude"),   // خط العرض للخريطة
  longitude: doublePrecision("longitude"), // خط الطول للخريطة
  description: text("description"),
  descriptionEn: text("description_en"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// جدول البلاغات: يخزن بلاغات المستخدمين عن احتياجات المساجد
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),      // المستخدم صاحب البلاغ
  mosqueId: integer("mosque_id").references(() => mosques.id), // المسجد المعني بالبلاغ
  mosqueName: text("mosque_name").notNull(),  // اسم المسجد (مكرر لتسهيل الاستعلام)
  title: text("title").notNull(),
  titleEn: text("title_en"),
  description: text("description").notNull(),
  descriptionEn: text("description_en"),
  type: varchar("type", { length: 20 }).notNull(),  // نوع البلاغ: maintenance / construction
  issueType: varchar("issue_type", { length: 50 }),  // نوع المشكلة: structural / electrical / plumbing
  location: text("location"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  images: text("images").array(),  // قائمة صور البلاغ (base64 data URIs)
  estimatedCost: doublePrecision("estimated_cost"),  // التسعيرة الأولية من مقدم البلاغ (اختياري)
  status: varchar("status", { length: 20 }).notNull().default("pending"),  // الحالة: pending / approved / rejected
  aiPriorityScore: integer("ai_priority_score").notNull().default(0),  // درجة الأولوية من Gemini (0-100)
  adminNotes: text("admin_notes"),  // ملاحظات المدير عند الرفض أو القبول
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// جدول المشاريع: يخزن المشاريع المعتمدة التي تقبل تبرعات
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").references(() => reports.id),       // البلاغ الذي أدى لإنشاء المشروع (اختياري)
  supervisorId: varchar("supervisor_id").references(() => users.id), // المشرف المسؤول عن المشروع
  title: text("title").notNull(),
  titleEn: text("title_en"),
  description: text("description").notNull(),
  descriptionEn: text("description_en"),
  type: varchar("type", { length: 20 }).notNull(),  // maintenance / construction
  mosqueId: integer("mosque_id").references(() => mosques.id),
  location: text("location"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  images: text("images").array(),
  fundingGoal: doublePrecision("funding_goal").notNull(),  // الهدف التمويلي بالريال السعودي
  amountRaised: doublePrecision("amount_raised").notNull().default(0),  // المبلغ المجموع حتى الآن
  status: varchar("status", { length: 20 }).notNull().default("approved"),  // approved / in_progress / completed
  aiPriorityScore: integer("ai_priority_score").notNull().default(50),  // درجة الأولوية من Gemini
  aiPriorityExplanation: text("ai_priority_explanation"),  // تفسير Gemini للدرجة بالعربية
  progress: integer("progress").notNull().default(0),  // نسبة الإنجاز (0-100)
  isVerified: boolean("is_verified").notNull().default(false),  // هل المشروع موثق رسمياً؟
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// جدول التبرعات: يخزن كل تبرع مالي أو عيني
export const donations = pgTable("donations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  projectId: integer("project_id").references(() => projects.id),
  amount: doublePrecision("amount").notNull(),  // المبلغ (0 للتبرعات العينية)
  type: varchar("type", { length: 20 }).notNull(),  // financial / in_kind
  inKindDetails: text("in_kind_details"),  // تفاصيل التبرع العيني (مواد بناء مثلاً)
  contactPhone: text("contact_phone"),    // رقم تواصل المتبرع العيني للتواصل معه
  paymentMethod: varchar("payment_method", { length: 20 }),  // mada / apple_pay / visa
  status: varchar("status", { length: 20 }).notNull().default("completed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// جدول التقييمات: يخزن تقييمات المتبرعين على المشاريع المكتملة
export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  projectId: integer("project_id").references(() => projects.id),
  rating: integer("rating").notNull(),  // تقييم من 1 إلى 5
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// جدول الإشعارات: يخزن إشعارات النظام للمستخدمين (ثنائية اللغة)
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  title: text("title").notNull(),      // عنوان الإشعار بالعربية
  titleEn: text("title_en"),          // عنوان الإشعار بالإنجليزية
  message: text("message").notNull(),  // نص الإشعار بالعربية
  messageEn: text("message_en"),      // نص الإشعار بالإنجليزية
  type: varchar("type", { length: 20 }),  // project_update / donation / assignment / promotion
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// جدول طلبات الترقية: المستخدمون يطلبون الترقية إلى مشرف
export const promotionRequests = pgTable("promotion_requests", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  reason: text("reason"),  // سبب طلب الترقية
  status: varchar("status", { length: 20 }).notNull().default("pending"),  // pending / approved / rejected
  adminNotes: text("admin_notes"),  // ملاحظات المدير عند البت في الطلب
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// مخططات الإدراج (Insert Schemas) باستخدام drizzle-zod
// تُستخدم للتحقق من صحة البيانات قبل إدراجها في قاعدة البيانات
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertMosqueSchema = createInsertSchema(mosques).omit({
  id: true,
  createdAt: true,
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  createdAt: true,
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDonationSchema = createInsertSchema(donations).omit({
  id: true,
  createdAt: true,
});

export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertPromotionRequestSchema = createInsertSchema(promotionRequests).omit({
  id: true,
  createdAt: true,
});

// أنواع TypeScript المستنتجة من مخططات Drizzle
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertMosque = z.infer<typeof insertMosqueSchema>;
export type Mosque = typeof mosques.$inferSelect;

export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reports.$inferSelect;

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

export type InsertDonation = z.infer<typeof insertDonationSchema>;
export type Donation = typeof donations.$inferSelect;

export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type Feedback = typeof feedback.$inferSelect;

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

export type InsertPromotionRequest = z.infer<typeof insertPromotionRequestSchema>;
export type PromotionRequest = typeof promotionRequests.$inferSelect;

export * from "./models/chat";

// مخططات التحقق (Validation Schemas) باستخدام Zod لمدخلات المستخدم

// التحقق من بيانات التسجيل: رقم هوية + اسم ثلاثي + كلمة مرور
export const registerSchema = z.object({
  nationalId: z.string().length(10, "رقم الهوية يجب أن يكون 10 أرقام").regex(/^\d{10}$/, "رقم الهوية يجب أن يكون أرقام فقط"),
  firstName: z.string().min(2, "الاسم الأول مطلوب"),
  secondName: z.string().min(2, "اسم الأب مطلوب"),
  thirdName: z.string().min(2, "اسم العائلة مطلوب"),
  password: z.string().min(6, "كلمة المرور يجب أن تكون 6 أحرف على الأقل"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "كلمات المرور غير متطابقة",
  path: ["confirmPassword"],
});

// التحقق من بيانات تسجيل الدخول العادي
export const loginSchema = z.object({
  nationalId: z.string().length(10, "رقم الهوية يجب أن يكون 10 أرقام"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

// التحقق من بيانات تحديث الملف الشخصي
// يشمل: الاسم الثلاثي (اختياري)، البريد الإلكتروني، رقم الجوال، والصورة الشخصية
export const updateProfileSchema = z.object({
  firstName: z.string().min(2, "الاسم الأول يجب أن يكون حرفين على الأقل").optional().nullable(),
  secondName: z.string().min(2, "اسم الأب يجب أن يكون حرفين على الأقل").optional().nullable(),
  thirdName: z.string().min(2, "اسم العائلة يجب أن يكون حرفين على الأقل").optional().nullable(),
  email: z.string().email("البريد الإلكتروني غير صالح").optional().nullable(),
  phone: z.string().optional().nullable(),
  avatar: z.string().optional().nullable(),
});

// التحقق من رمز دخول المدير
export const adminLoginSchema = z.object({
  accessCode: z.string().min(4, "رمز الدخول مطلوب"),
});

// أنواع TypeScript للمدخلات المحققة
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
