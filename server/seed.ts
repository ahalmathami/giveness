// وحدة البيانات التجريبية: تُعبئ قاعدة البيانات ببيانات أولية لمساجد ومشاريع أبها
import { storage } from "./storage";
import bcrypt from "bcryptjs";

// دالة البيانات التجريبية الرئيسية - تتحقق أولاً من عدم وجود بيانات مسبقاً
export async function seedDatabase() {
  // تجنب إعادة البذر إذا كانت قاعدة البيانات تحتوي على أكثر من مستخدم واحد
  const existingUsers = await storage.getAllUsers();
  if (existingUsers.length > 1) {
    return { message: "Database already seeded", seeded: false };
  }

  // تشفير كلمة المرور المشتركة "123456" لجميع المستخدمين التجريبيين
  const hashedPassword = await bcrypt.hash("123456", 10);

  // إنشاء مشرف البناء (سارة الفايد)
  const supervisor1 = await storage.createUser({
    nationalId: "1234567891",
    firstName: "سارة",
    secondName: "أحمد",
    thirdName: "الفايد",
    password: hashedPassword,
    role: "supervisor",
    supervisorType: "construction_supervisor",
    email: "sara@giveness.sa",
    phone: "0501234567",
    avatar: null,
    locationFocus: "أبها",
    isActive: true,
  });

  // إنشاء مشرف الصيانة (خالد العسيري)
  const supervisor2 = await storage.createUser({
    nationalId: "1234567892",
    firstName: "خالد",
    secondName: "محمد",
    thirdName: "العسيري",
    password: hashedPassword,
    role: "supervisor",
    supervisorType: "maintenance_supervisor",
    email: "khalid@giveness.sa",
    phone: "0509876543",
    avatar: null,
    locationFocus: "أبها",
    isActive: true,
  });

  // إنشاء المتبرع الأول (فاطمة الشهري)
  const donor1 = await storage.createUser({
    nationalId: "1234567893",
    firstName: "فاطمة",
    secondName: "علي",
    thirdName: "الشهري",
    password: hashedPassword,
    role: "user",
    supervisorType: null,
    email: "fatima@email.com",
    phone: "0551234567",
    avatar: null,
    locationFocus: null,
    isActive: true,
  });

  // إنشاء المتبرع الثاني (يوسف القحطاني)
  const donor2 = await storage.createUser({
    nationalId: "1234567894",
    firstName: "يوسف",
    secondName: "عبدالله",
    thirdName: "القحطاني",
    password: hashedPassword,
    role: "user",
    supervisorType: null,
    email: "yusuf@email.com",
    phone: "0559876543",
    avatar: null,
    locationFocus: null,
    isActive: true,
  });

  // إنشاء مسجد النور في حي المنسك بأبها
  const mosque1 = await storage.createMosque({
    name: "مسجد النور",
    nameEn: "Al-Noor Mosque",
    location: "حي المنسك، أبها",
    locationEn: "Al-Mansak District, Abha",
    latitude: 18.2164,
    longitude: 42.5053,
    description: "مسجد يحتاج لإعادة بناء بعد تضرره من الأمطار",
    descriptionEn: "Mosque needs reconstruction after rain damage",
  });

  // إنشاء مسجد الرحمة في حي الخالدية بأبها
  const mosque2 = await storage.createMosque({
    name: "مسجد الرحمة",
    nameEn: "Al-Rahma Mosque",
    location: "حي الخالدية، أبها",
    locationEn: "Al-Khalidiya District, Abha",
    latitude: 18.2234,
    longitude: 42.5123,
    description: "مسجد قديم يحتاج لصيانة شاملة",
    descriptionEn: "Old mosque needing comprehensive maintenance",
  });

  // إنشاء مسجد الفلاح في خميس مشيط
  const mosque3 = await storage.createMosque({
    name: "مسجد الفلاح",
    nameEn: "Al-Falah Mosque",
    location: "حي الموظفين، خميس مشيط",
    locationEn: "Al-Muwazzafin District, Khamis Mushait",
    latitude: 18.3000,
    longitude: 42.7333,
    description: "مسجد جديد قيد الإنشاء لخدمة الحي",
    descriptionEn: "New mosque under construction to serve the district",
  });

  // إنشاء مسجد التوحيد في قرية الحبلة
  const mosque4 = await storage.createMosque({
    name: "مسجد التوحيد",
    nameEn: "Al-Tawheed Mosque",
    location: "قرية الحبلة، أبها",
    locationEn: "Al-Habala Village, Abha",
    latitude: 18.1500,
    longitude: 42.4500,
    description: "مسجد في قرية نائية يحتاج لتوسعة",
    descriptionEn: "Rural village mosque needs expansion",
  });

  // إنشاء مسجد الإحسان في حي النسيم بأبها
  const mosque5 = await storage.createMosque({
    name: "مسجد الإحسان",
    nameEn: "Al-Ihsan Mosque",
    location: "حي النسيم، أبها",
    locationEn: "Al-Naseem District, Abha",
    latitude: 18.2300,
    longitude: 42.4900,
    description: "مسجد يحتاج لصيانة نظام الكهرباء والتكييف",
    descriptionEn: "Mosque needs electrical and AC system maintenance",
  });

  // إنشاء بلاغ عن تضرر سقف مسجد النور (معتمد، أولوية 85)
  const report1 = await storage.createReport({
    userId: donor1.id,
    mosqueId: mosque1.id,
    mosqueName: "مسجد النور",
    title: "تضرر سقف مسجد النور",
    titleEn: "Al-Noor Mosque Roof Damage",
    description: "تعرض سقف المسجد لتسريب مياه بسبب الأمطار الغزيرة مما أدى لتلف جزء كبير من السقف والجدران الداخلية. يحتاج لإصلاح عاجل قبل موسم الأمطار القادم.",
    descriptionEn: "The mosque roof suffered water leakage due to heavy rain causing significant damage to the roof and interior walls. Needs urgent repair before next rain season.",
    type: "maintenance",
    issueType: "structural",
    location: "حي المنسك، أبها",
    latitude: 18.2164,
    longitude: 42.5053,
    images: [],
    status: "approved",
    aiPriorityScore: 85,
    adminNotes: null,
  });

  // إنشاء بلاغ عن بناء مسجد جديد في خميس مشيط (معتمد، أولوية 75)
  const report2 = await storage.createReport({
    userId: donor2.id,
    mosqueId: mosque3.id,
    mosqueName: "مسجد الفلاح",
    title: "بناء مسجد جديد في حي الموظفين",
    titleEn: "New Mosque Construction in Al-Muwazzafin",
    description: "الحي يفتقر لمسجد قريب ويضطر السكان للذهاب لمسافات بعيدة لأداء الصلاة. نحتاج لبناء مسجد جديد يخدم أكثر من 500 عائلة.",
    descriptionEn: "The district lacks a nearby mosque and residents have to travel far for prayers. Need to build a new mosque serving 500+ families.",
    type: "construction",
    issueType: null,
    location: "حي الموظفين، خميس مشيط",
    latitude: 18.3000,
    longitude: 42.7333,
    images: [],
    status: "approved",
    aiPriorityScore: 75,
    adminNotes: null,
  });

  // إنشاء بلاغ عن صيانة الكهرباء في مسجد الإحسان (معلق، أولوية 70)
  const report3 = await storage.createReport({
    userId: donor1.id,
    mosqueId: mosque5.id,
    mosqueName: "مسجد الإحسان",
    title: "صيانة نظام الكهرباء",
    titleEn: "Electrical System Maintenance",
    description: "نظام الكهرباء في المسجد قديم ويشكل خطراً على سلامة المصلين. يحتاج لتحديث كامل مع تركيب نظام تكييف جديد.",
    descriptionEn: "The mosque electrical system is old and poses safety risks. Needs complete upgrade with new AC system installation.",
    type: "maintenance",
    issueType: "electrical",
    location: "حي النسيم، أبها",
    latitude: 18.2300,
    longitude: 42.4900,
    images: [],
    status: "pending",
    aiPriorityScore: 70,
    adminNotes: null,
  });

  // إنشاء بلاغ عن توسعة مسجد قرية الحبلة (معلق، أولوية 65)
  const report4 = await storage.createReport({
    userId: donor2.id,
    mosqueId: mosque4.id,
    mosqueName: "مسجد التوحيد",
    title: "توسعة مسجد قرية الحبلة",
    titleEn: "Al-Habala Village Mosque Expansion",
    description: "المسجد صغير جداً ولا يتسع لعدد المصلين المتزايد في القرية. يحتاج لتوسعة تشمل إضافة مصلى للنساء.",
    descriptionEn: "The mosque is too small for the growing number of worshippers. Needs expansion including adding a women's prayer area.",
    type: "construction",
    issueType: null,
    location: "قرية الحبلة، أبها",
    latitude: 18.1500,
    longitude: 42.4500,
    images: [],
    status: "pending",
    aiPriorityScore: 65,
    adminNotes: null,
  });

  // إنشاء مشروع ترميم سقف مسجد النور (45% مكتمل، تحت الإشراف)
  const project1 = await storage.createProject({
    reportId: report1.id,
    supervisorId: supervisor2.id,
    title: "ترميم سقف مسجد النور",
    titleEn: "Al-Noor Mosque Roof Restoration",
    description: "مشروع ترميم شامل لسقف مسجد النور المتضرر من الأمطار، يشمل إصلاح العزل المائي وتجديد السقف والجدران الداخلية.",
    descriptionEn: "Complete roof restoration project for Al-Noor Mosque damaged by rain, including waterproofing repair and interior wall renewal.",
    type: "maintenance",
    mosqueId: mosque1.id,
    location: "حي المنسك، أبها",
    latitude: 18.2164,
    longitude: 42.5053,
    images: [],
    fundingGoal: 150000,
    amountRaised: 87500,
    status: "in_progress",
    aiPriorityScore: 85,
    progress: 45,
    isVerified: true,
  });

  // إنشاء مشروع بناء مسجد الفلاح الجديد (30% مكتمل)
  const project2 = await storage.createProject({
    reportId: report2.id,
    supervisorId: supervisor1.id,
    title: "بناء مسجد الفلاح الجديد",
    titleEn: "New Al-Falah Mosque Construction",
    description: "بناء مسجد جديد بمساحة 800 متر مربع يتسع لـ 500 مصلٍ، يشمل مصلى رجال ونساء ومرافق وضوء ومواقف سيارات.",
    descriptionEn: "Building a new 800sqm mosque accommodating 500 worshippers, including men's and women's prayer halls, ablution facilities, and parking.",
    type: "construction",
    mosqueId: mosque3.id,
    location: "حي الموظفين، خميس مشيط",
    latitude: 18.3000,
    longitude: 42.7333,
    images: [],
    fundingGoal: 2500000,
    amountRaised: 750000,
    status: "in_progress",
    aiPriorityScore: 75,
    progress: 30,
    isVerified: true,
  });

  // إنشاء مشروع صيانة مسجد الرحمة (بدون مشرف، بانتظار التخصيص)
  const project3 = await storage.createProject({
    reportId: null,
    supervisorId: null,
    title: "صيانة مسجد الرحمة الشاملة",
    titleEn: "Al-Rahma Mosque Comprehensive Maintenance",
    description: "صيانة شاملة لمسجد الرحمة تشمل تجديد السجاد والطلاء وإصلاح أنظمة السباكة والكهرباء.",
    descriptionEn: "Comprehensive maintenance including carpet renewal, painting, plumbing and electrical system repairs.",
    type: "maintenance",
    mosqueId: mosque2.id,
    location: "حي الخالدية، أبها",
    latitude: 18.2234,
    longitude: 42.5123,
    images: [],
    fundingGoal: 80000,
    amountRaised: 55000,
    status: "approved",
    aiPriorityScore: 60,
    progress: 0,
    isVerified: false,
  });

  // إنشاء مشروع تركيب تكييف مسجد الإحسان (مكتمل 100%)
  const project4 = await storage.createProject({
    reportId: null,
    supervisorId: supervisor2.id,
    title: "تركيب نظام تكييف مسجد الإحسان",
    titleEn: "Al-Ihsan Mosque AC Installation",
    description: "تركيب نظام تكييف مركزي جديد في مسجد الإحسان مع تحديث نظام الكهرباء بالكامل.",
    descriptionEn: "Installing a new central AC system in Al-Ihsan Mosque with complete electrical system upgrade.",
    type: "maintenance",
    mosqueId: mosque5.id,
    location: "حي النسيم، أبها",
    latitude: 18.2300,
    longitude: 42.4900,
    images: [],
    fundingGoal: 120000,
    amountRaised: 120000,
    status: "completed",
    aiPriorityScore: 70,
    progress: 100,
    isVerified: true,
  });

  // إنشاء تبرعات مالية من المتبرعَين للمشاريع المختلفة
  await storage.createDonation({
    userId: donor1.id,
    projectId: project1.id,
    amount: 5000,
    type: "financial",
    inKindDetails: null,
    paymentMethod: "mada",
    status: "completed",
  });

  await storage.createDonation({
    userId: donor2.id,
    projectId: project1.id,
    amount: 10000,
    type: "financial",
    inKindDetails: null,
    paymentMethod: "apple_pay",
    status: "completed",
  });

  await storage.createDonation({
    userId: donor1.id,
    projectId: project2.id,
    amount: 25000,
    type: "financial",
    inKindDetails: null,
    paymentMethod: "visa",
    status: "completed",
  });

  await storage.createDonation({
    userId: donor2.id,
    projectId: project2.id,
    amount: 50000,
    type: "financial",
    inKindDetails: null,
    paymentMethod: "mada",
    status: "completed",
  });

  await storage.createDonation({
    userId: donor1.id,
    projectId: project3.id,
    amount: 15000,
    type: "financial",
    inKindDetails: null,
    paymentMethod: "apple_pay",
    status: "completed",
  });

  await storage.createDonation({
    userId: donor2.id,
    projectId: project4.id,
    amount: 30000,
    type: "financial",
    inKindDetails: null,
    paymentMethod: "mada",
    status: "completed",
  });

  // تبرع عيني: أسمنت وحديد لمشروع مسجد النور
  await storage.createDonation({
    userId: donor1.id,
    projectId: project1.id,
    amount: 0,
    type: "in_kind",
    inKindDetails: "20 كيس أسمنت + 5 أطنان حديد",
    paymentMethod: null,
    status: "completed",
  });

  // إضافة تقييمات المتبرعين على المشاريع
  await storage.createFeedback({
    userId: donor1.id,
    projectId: project4.id,
    rating: 5,
    comment: "مشروع رائع وإنجاز سريع. جزاكم الله خيراً",
  });

  await storage.createFeedback({
    userId: donor2.id,
    projectId: project1.id,
    rating: 4,
    comment: "العمل يسير بشكل جيد. نتمنى الإسراع في الإنجاز",
  });

  // إنشاء إشعارات تجريبية للمستخدمين
  await storage.createNotification({
    userId: donor1.id,
    title: "تحديث مشروع مسجد النور",
    titleEn: "Al-Noor Mosque Project Update",
    message: "تم الانتهاء من المرحلة الأولى بنسبة 45%. شكراً لدعمكم!",
    messageEn: "Phase 1 completed at 45%. Thank you for your support!",
    type: "project_update",
    isRead: false,
  });

  await storage.createNotification({
    userId: donor2.id,
    title: "شكراً على تبرعك",
    titleEn: "Thank You for Your Donation",
    message: "تم استلام تبرعك بقيمة 50,000 ر.س لمشروع مسجد الفلاح. جزاك الله خيراً.",
    messageEn: "Your donation of SAR 50,000 for Al-Falah Mosque has been received. May Allah reward you.",
    type: "donation",
    isRead: true,
  });

  await storage.createNotification({
    userId: supervisor1.id,
    title: "مهمة جديدة",
    titleEn: "New Assignment",
    message: "تم إسناد مشروع بناء مسجد الفلاح إليك. يرجى مراجعة التفاصيل.",
    messageEn: "Al-Falah Mosque construction project has been assigned to you. Please review the details.",
    type: "assignment",
    isRead: false,
  });

  // إعادة ملخص البيانات التي تمت إضافتها
  return { 
    message: "Database seeded successfully",
    seeded: true,
    data: {
      users: 4,
      mosques: 5,
      reports: 4,
      projects: 4,
      donations: 7,
      feedback: 2,
      notifications: 3,
    }
  };
}
