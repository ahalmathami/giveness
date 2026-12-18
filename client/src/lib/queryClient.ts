// إعداد React Query Client المركزي لإدارة حالة البيانات على جانب العميل
import { QueryClient, QueryFunction } from "@tanstack/react-query";

// دالة مساعدة: ترمي خطأ إذا كانت استجابة HTTP غير ناجحة
async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// دالة عامة لطلبات API بدعم JSON وإرفاق بيانات الاعتماد
export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

// نوع تصرف الـ Query Function عند استجابة 401 (غير مصرح)
type UnauthorizedBehavior = "returnNull" | "throw";

// مصنع Query Function لاستخدامها في React Query مع خيار التعامل مع 401
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    // إعادة null بدل الخطأ في حالة 401 (لصفحات تتحمل عدم المصادقة)
    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

// إعداد QueryClient الافتراضي: لا إعادة جلب تلقائية، بيانات ثابتة، بدون retries
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
