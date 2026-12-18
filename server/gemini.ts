// وحدة تكامل Gemini AI لتحليل أولوية البلاغات بالذكاء الاصطناعي
import { GoogleGenAI, type Part } from "@google/genai";

// دالة تُنشئ عميل Gemini باستخدام مفتاح API ورابط Base URL من متغيرات البيئة (Replit Integrations)
export function getGeminiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY ?? "dummy",
    httpOptions: {
      apiVersion: "",
      baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
    },
  });
}

// نوع نتيجة تحليل الأولوية: الدرجة، التفسير، والمصدر (gemini أو fallback)
export interface PriorityResult {
  score: number;
  explanation: string;
  source: "gemini" | "fallback";
}

// دالة مساعدة: تحليل رابط Data URI لاستخراج نوع الملف والبيانات Base64
function extractBase64Data(dataUri: string): { mimeType: string; data: string } | null {
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

// خوارزمية الأولوية الاحتياطية: تُستخدم عند تعذّر الاتصال بـ Gemini
// تحسب درجة الأولوية بناءً على: نوع البلاغ، نوع المشكلة، عمر البلاغ، الموقع، والتكلفة
function fallbackScore(params: {
  type?: string;
  issueType?: string;
  description?: string;
  location?: string;
  createdAt?: string;
  estimatedCost?: number;
}): PriorityResult {
  let score = 0;
  const { type, issueType, description, location, createdAt, estimatedCost } = params;

  // إضافة نقاط بناءً على نوع البلاغ (بناء أعلى من صيانة)
  if (type === "construction") score += 30;
  else if (type === "maintenance") score += 20;

  // إضافة نقاط بناءً على نوع المشكلة (الهيكلية والأمان أخطر)
  const issue = (issueType ?? "").toLowerCase();
  if (
    issue.includes("structural") || issue.includes("safety") ||
    issue.includes("هيكلي") || issue.includes("أمان")
  ) score += 25;
  else if (issue.includes("electrical") || issue.includes("كهرباء")) score += 20;
  else if (issue.includes("plumbing") || issue.includes("سباكة")) score += 15;
  else score += 5;

  // إضافة نقاط بناءً على عمر البلاغ (كلما طال، زادت الأولوية)
  if (createdAt) {
    const days = Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24));
    if (days > 90) score += 20;
    else if (days > 30) score += 15;
    else if (days > 7) score += 10;
  }

  // إضافة نقاط إضافية للمساجد الريفية أو في القرى
  const loc = (location ?? "").toLowerCase();
  if (loc.includes("قرية") || loc.includes("village") || loc.includes("ريف") || loc.includes("rural")) {
    score += 10;
  }

  // نقطة إضافية للوصف المفصّل والتكلفة العالية
  if ((description ?? "").length > 200) score += 5;
  if (estimatedCost && estimatedCost > 100000) score += 10;

  // تحديد الدرجة بحد أقصى 100
  score = Math.min(score, 100);

  // توليد تفسير نصي عربي بناءً على مستوى الدرجة
  let explanation = "الأولوية محسوبة بناءً على نوع المشكلة والظروف العامة.";
  if (score >= 70) explanation = "ضرر بالغ يستوجب تدخلاً عاجلاً.";
  else if (score >= 50) explanation = "مشكلة خطيرة تحتاج اهتماماً سريعاً.";
  else if (score >= 30) explanation = "مشكلة متوسطة الخطورة يُوصى بمعالجتها.";

  return { score, explanation, source: "fallback" };
}

// الدالة الرئيسية لتحليل أولوية البلاغ باستخدام Gemini 2.5 Flash
// تُرسل الصور (حتى 3 صور) كـ inlineData مع prompt عربي شامل
// تُعيد درجة من 0-100 وتفسير عربي
// في حالة الفشل أو غياب بيانات الاعتماد، تستخدم خوارزمية الـ fallback
export async function analyzeReportPriority(params: {
  type?: string;
  issueType?: string;
  description?: string;
  location?: string;
  createdAt?: string;
  estimatedCost?: number;
  images?: string[];
}): Promise<PriorityResult> {
  const apiKey = process.env.AI_INTEGRATIONS_GEMINI_API_KEY;
  const baseUrl = process.env.AI_INTEGRATIONS_GEMINI_BASE_URL;

  // إذا لم تتوفر بيانات اعتماد Gemini، استخدم الخوارزمية الاحتياطية مباشرة
  if (!apiKey || !baseUrl) {
    console.log("[Gemini] Missing API credentials, using fallback scoring");
    return fallbackScore(params);
  }

  try {
    const client = getGeminiClient();
    const { type, issueType, description, location, estimatedCost, images } = params;

    // قائمة أجزاء المحتوى المُرسلة إلى Gemini (صور + نص)
    const parts: Part[] = [];

    // إرفاق الصور كـ inlineData (حتى 3 صور فقط لتجنب تجاوز حد الـ tokens)
    if (images && images.length > 0) {
      for (const img of images.slice(0, 3)) {
        const parsed = extractBase64Data(img);
        if (parsed) {
          parts.push({ inlineData: { mimeType: parsed.mimeType, data: parsed.data } });
        }
      }
    }

    // بناء نص prompt عربي يشرح نوع البلاغ والمعايير المطلوبة
    const typeLabel = type === "construction" ? "بناء مسجد جديد" : "صيانة مسجد";
    const costText = estimatedCost
      ? `التكلفة التقديرية: ${estimatedCost.toLocaleString("ar-SA")} ريال سعودي.`
      : "";

    const prompt = `أنت خبير في تقييم مشاريع صيانة وبناء المساجد. قيّم أولوية هذا البلاغ ومدى إلحاحيته.

نوع البلاغ: ${typeLabel}
نوع المشكلة: ${issueType ?? "غير محدد"}
الوصف: ${description ?? "لا يوجد وصف"}
الموقع: ${location ?? "غير محدد"}
${costText}

${parts.length > 0 ? "تم إرفاق صور للبلاغ. حلل الضرر الظاهر في الصور." : "لا توجد صور مرفقة."}

أجب بصيغة JSON فقط بدون أي نص إضافي:
{
  "score": <رقم من 0 إلى 100 يمثل درجة الأولوية>,
  "explanation": "<جملة قصيرة بالعربية تشرح سبب هذه الدرجة>"
}

معايير التقييم:
- 90-100: خطر داهم، يهدد سلامة المصلين أو البنية التحتية
- 70-89: ضرر بالغ يستوجب تدخلاً عاجلاً
- 50-69: مشكلة خطيرة تحتاج اهتماماً سريعاً
- 30-49: مشكلة متوسطة الخطورة
- 0-29: مشكلة بسيطة أو تحسين اختياري`;

    // إضافة نص الـ prompt كجزء نصي في نهاية قائمة الأجزاء
    parts.push({ text: prompt });

    // إرسال الطلب إلى Gemini 2.5 Flash مع إعدادات توليد النص
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts }],
      config: {
        maxOutputTokens: 8192,
        temperature: 0.2,
      },
    });

    // استخراج JSON من نص الرد وتحويله إلى درجة وتفسير
    const text = response.text?.trim() ?? "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");

    const parsed: { score?: unknown; explanation?: unknown } = JSON.parse(jsonMatch[0]);

    // ضمان أن الدرجة تقع بين 0 و 100
    const score = Math.max(0, Math.min(100, parseInt(String(parsed.score ?? 50)) || 50));
    const explanation = typeof parsed.explanation === "string"
      ? parsed.explanation
      : "تحليل Gemini AI للبلاغ.";

    return { score, explanation, source: "gemini" };
  } catch (err) {
    // عند فشل Gemini لأي سبب، استخدم الخوارزمية الاحتياطية
    console.error("[Gemini] Priority analysis failed, using fallback:", err);
    return fallbackScore(params);
  }
}
