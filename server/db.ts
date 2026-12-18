// استيراد مكتبة pg للتواصل مع قاعدة بيانات PostgreSQL
import { Pool } from "pg";
// استيراد Drizzle ORM لاستخدامه مع node-postgres
import { drizzle } from "drizzle-orm/node-postgres";
// استيراد مخطط قاعدة البيانات المشترك
import * as schema from "@shared/schema";

// التحقق من وجود متغير البيئة الخاص برابط قاعدة البيانات
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
}

// إنشاء pool اتصالات PostgreSQL باستخدام رابط قاعدة البيانات
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// إنشاء عميل Drizzle ORM مع ربط مخطط قاعدة البيانات
export const db = drizzle(pool, { schema });
