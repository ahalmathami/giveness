// دوال مساعدة مشتركة للواجهة الأمامية
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

// دالة cn: تدمج أسماء CSS classes مع دعم Tailwind CSS لتجنب تعارض الكلاسات
// تُستخدم في جميع مكونات shadcn/ui وتُعرّف حالات conditional classes بسهولة
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
