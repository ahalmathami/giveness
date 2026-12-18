// نقطة الدخول الرئيسية للخادم - يهيئ Express ويشغّل HTTP server
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";

// إنشاء تطبيق Express و HTTP server
const app = express();
const httpServer = createServer(app);

// إضافة حقل rawBody لطلبات HTTP (لاستخدامه عند التحقق من التوقيعات)
declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

// تفعيل قراءة جسم الطلبات بصيغة JSON مع دعم ملفات Base64 حتى 50MB
app.use(
  express.json({
    limit: '50mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

// تفعيل قراءة جسم الطلبات بصيغة URL-encoded
app.use(express.urlencoded({ extended: false }));

// دالة تسجيل مع طابع زمني مقروء
export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

// Middleware لتسجيل كل طلب API مع المدة الزمنية وحالة الاستجابة
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  // اعتراض استجابة JSON لتسجيلها
  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  // تسجيل تفاصيل الطلب بعد اكتمال الاستجابة
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

// تسجيل جميع مسارات API وتشغيل الخادم
(async () => {
  await registerRoutes(httpServer, app);

  // معالجة الأخطاء العامة وإعادة رسالة خطأ مناسبة
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // في بيئة الإنتاج: تقديم ملفات React المبنية
  // في بيئة التطوير: استخدام Vite Dev Server مع HMR
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // تشغيل الخادم على المنفذ المحدد في متغير البيئة PORT أو 5000 افتراضياً
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
