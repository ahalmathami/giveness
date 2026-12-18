// وحدة تقديم الملفات الثابتة في بيئة الإنتاج
import express, { type Express } from "express";
import fs from "fs";
import path from "path";

// دالة تهيئ Express لتقديم ملفات React المبنية (dist/public)
export function serveStatic(app: Express) {
  // مسار مجلد الملفات المبنية
  const distPath = path.resolve(__dirname, "public");

  // التحقق من وجود مجلد البناء، وإلا يُرمى خطأ يطلب تشغيل build أولاً
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  // تقديم الملفات الثابتة (JS, CSS, images...) من مجلد البناء
  app.use(express.static(distPath));

  // للمسارات التي لا تطابق ملفاً موجوداً، أعد توجيه الطلب إلى index.html (SPA routing)
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
