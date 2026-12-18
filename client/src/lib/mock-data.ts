export interface Project {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  type: 'construction' | 'maintenance';
  location: string;
  locationEn: string;
  gpsCoords: { lat: number; lng: number };
  targetAmount: number;
  currentAmount: number;
  progress: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  aiScore: number;
  status: 'pending' | 'approved' | 'in_progress' | 'completed';
  verified: boolean;
  images: string[];
  supervisorId?: string;
  distance?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Donation {
  id: string;
  userId: string;
  projectId: string;
  projectTitle: string;
  projectTitleEn: string;
  amount: number;
  type: 'financial' | 'in_kind';
  inKindDetails?: string;
  paymentMethod?: 'mada' | 'visa' | 'apple_pay';
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
}

export interface Report {
  id: string;
  userId: string;
  userName: string;
  title: string;
  titleEn: string;
  description: string;
  type: 'maintenance' | 'construction';
  location: string;
  gpsCoords: { lat: number; lng: number };
  images: string[];
  status: 'pending' | 'reviewed' | 'approved' | 'rejected';
  createdAt: Date;
}

export interface UserStats {
  totalDonations: number;
  totalAmount: number;
  mosquesHelped: number;
  worshippers: number;
  sqMeters: number;
}

export const mockProjects: Project[] = [
  {
    id: '1',
    title: 'توسعة مسجد النور',
    titleEn: 'Al-Noor Mosque Expansion',
    description: 'توسيع قاعة الصلاة الرئيسية لاستيعاب 500 مصلٍ إضافي',
    descriptionEn: 'Expanding the main prayer hall to accommodate 500 more worshippers',
    type: 'construction',
    location: 'القاهرة، مصر',
    locationEn: 'Cairo, Egypt',
    gpsCoords: { lat: 30.0444, lng: 31.2357 },
    targetAmount: 100000,
    currentAmount: 80000,
    progress: 75,
    priority: 'high',
    aiScore: 92,
    status: 'in_progress',
    verified: true,
    images: ['https://images.unsplash.com/photo-1564769625905-50e93615e769?w=800'],
    supervisorId: '2',
    distance: '5km',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-12-01'),
  },
  {
    id: '2',
    title: 'مسجد السلام',
    titleEn: 'Masjid Al-Salam',
    description: 'بناء مسجد جديد في منطقة سكنية تفتقر للمساجد',
    descriptionEn: 'Building a new mosque in a residential area lacking mosques',
    type: 'construction',
    location: 'باندونغ، إندونيسيا',
    locationEn: 'Bandung, Indonesia',
    gpsCoords: { lat: -6.9175, lng: 107.6191 },
    targetAmount: 50000,
    currentAmount: 15000,
    progress: 30,
    priority: 'medium',
    aiScore: 78,
    status: 'in_progress',
    verified: true,
    images: ['https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=800'],
    distance: '12km',
    createdAt: new Date('2024-03-20'),
    updatedAt: new Date('2024-11-28'),
  },
  {
    id: '3',
    title: 'توسعة مسجد الرحمن',
    titleEn: 'Masjid Ar-Rahman Expansion',
    description: 'توسيع المسجد لاستيعاب 500 مصلٍ إضافي. الأساسات قيد العمل...',
    descriptionEn: 'Expanding the main prayer hall to accommodate 500 more worshippers. The foundation is...',
    type: 'construction',
    location: 'الرياض، السعودية',
    locationEn: 'Riyadh, Saudi Arabia',
    gpsCoords: { lat: 24.7136, lng: 46.6753 },
    targetAmount: 100000,
    currentAmount: 80000,
    progress: 80,
    priority: 'critical',
    aiScore: 98,
    status: 'in_progress',
    verified: true,
    images: ['https://images.unsplash.com/photo-1545167496-c1e092d383a2?w=800'],
    supervisorId: '2',
    distance: '5km',
    createdAt: new Date('2024-06-01'),
    updatedAt: new Date('2024-12-05'),
  },
  {
    id: '4',
    title: 'تركيب سجاد جديد',
    titleEn: 'New Carpet Installation',
    description: 'استبدال السجاد القديم بسجاد عالي الجودة للقاعة الرئيسية',
    descriptionEn: 'Replacing the old worn-out carpets with high-quality, comfortable prayer rugs for the main hall',
    type: 'maintenance',
    location: 'مسجد وسط المدينة',
    locationEn: 'City Center Mosque',
    gpsCoords: { lat: 21.4858, lng: 39.1925 },
    targetAmount: 10000,
    currentAmount: 2000,
    progress: 20,
    priority: 'medium',
    aiScore: 72,
    status: 'approved',
    verified: true,
    images: ['https://images.unsplash.com/photo-1519817650390-64a93db51149?w=800'],
    distance: '12km',
    createdAt: new Date('2024-02-10'),
    updatedAt: new Date('2024-10-15'),
  },
  {
    id: '5',
    title: 'صيانة التكييف',
    titleEn: 'AC Maintenance',
    description: 'صيانة شاملة لنظام التكييف وإصلاح الأعطال',
    descriptionEn: 'Comprehensive maintenance of the AC system and repair of malfunctions',
    type: 'maintenance',
    location: 'مركز المجتمع',
    locationEn: 'Community Center',
    gpsCoords: { lat: 27.0046, lng: 49.6225 },
    targetAmount: 20000,
    currentAmount: 19000,
    progress: 95,
    priority: 'high',
    aiScore: 85,
    status: 'completed',
    verified: true,
    images: [],
    distance: '8.5km',
    createdAt: new Date('2024-08-01'),
    updatedAt: new Date('2024-12-01'),
  },
];

export const mockDonations: Donation[] = [
  {
    id: '1',
    userId: '1',
    projectId: '1',
    projectTitle: 'توسعة مسجد النور',
    projectTitleEn: 'Al-Noor Mosque Expansion',
    amount: 500,
    type: 'financial',
    paymentMethod: 'mada',
    status: 'completed',
    createdAt: new Date('2024-11-15'),
  },
  {
    id: '2',
    userId: '1',
    projectId: '2',
    projectTitle: 'مسجد السلام',
    projectTitleEn: 'Masjid Al-Salam',
    amount: 250,
    type: 'financial',
    paymentMethod: 'visa',
    status: 'completed',
    createdAt: new Date('2024-11-20'),
  },
  {
    id: '3',
    userId: '1',
    projectId: '1',
    projectTitle: 'توسعة مسجد النور',
    projectTitleEn: 'Al-Noor Mosque Expansion',
    amount: 0,
    type: 'in_kind',
    inKindDetails: '50 units AC',
    status: 'completed',
    createdAt: new Date('2024-10-05'),
  },
  {
    id: '4',
    userId: '1',
    projectId: '3',
    projectTitle: 'توسعة مسجد الرحمن',
    projectTitleEn: 'Masjid Ar-Rahman Expansion',
    amount: 500,
    type: 'financial',
    paymentMethod: 'apple_pay',
    status: 'completed',
    createdAt: new Date('2024-12-01'),
  },
];

export const mockReports: Report[] = [
  {
    id: '1',
    userId: '5',
    userName: 'Ahmed Ali',
    title: 'مسجد الرحمن',
    titleEn: 'Al-Rahman Mosque',
    description: 'Roof repair required due to recent heavy rains causing leak...',
    type: 'maintenance',
    location: 'الرياض',
    gpsCoords: { lat: 24.6877, lng: 46.7219 },
    images: ['https://images.unsplash.com/photo-1564769625905-50e93615e769?w=400'],
    status: 'pending',
    createdAt: new Date('2024-12-08'),
  },
  {
    id: '2',
    userId: '6',
    userName: 'Yusuf Khan',
    title: 'قطعة وسط المدينة',
    titleEn: 'City Center Plot',
    description: 'New foundation project for the community center extension...',
    type: 'construction',
    location: 'جدة',
    gpsCoords: { lat: 21.4925, lng: 39.2154 },
    images: ['https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=400'],
    status: 'pending',
    createdAt: new Date('2024-12-05'),
  },
];

export const mockUserStats: UserStats = {
  totalDonations: 4,
  totalAmount: 1250,
  mosquesHelped: 3,
  worshippers: 150,
  sqMeters: 450,
};

export const mockAdminStats = {
  totalDonations: 1200000,
  activeProjects: 45,
  newProjects: 5,
  pendingApprovals: 8,
  donationTrends: [180, 220, 280, 320, 380, 450],
};
