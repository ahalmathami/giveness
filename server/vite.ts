// وحدة إعداد Vite Dev Server في بيئة التطوير مع دعم HMR
import { type Express } from "express";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";

// إنشاء logger خاص بـ Vite
const viteLogger = createLogger();

// دالة تهيئ Vite كـ middleware داخل Express مع دعم Hot Module Replacement
export async function setupVite(server: Server, app: Express) {
  const serverOptions = {
    middlewareMode: true,
    // ربط HMR بنفس HTTP server لتجنب مشاكل CORS
    hmr: { server, path: "/vite-hmr" },
    allowedHosts: true as const,
  };

  // إنشاء Vite server بإعدادات المشروع مع إخراج الأخطاء وإيقاف العملية
  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  // تفعيل middlewares الخاصة بـ Vite (معالجة ملفات TS/TSX وغيرها)
  app.use(vite.middlewares);

  // معالجة كل الطلبات الأخرى بإعادة index.html بعد تحويله عبر Vite
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      // قراءة ملف index.html من القرص في كل مرة لضمان الحداثة
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // إضافة version عشوائي لـ main.tsx لمنع التخزين المؤقت
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );

      // تحويل HTML عبر Vite وإرساله للمتصفح
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}
