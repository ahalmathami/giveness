// صفحة المراقبة والتحليل للمدير: لوحة بيانات متقدمة لمتابعة أداء المنصة
// تعرض: إحصائيات التبرعات، حالة البلاغات، توزيع المشاريع، خريطة Leaflet تفاعلية، وأداء المشرفين
// الخريطة: مساجد باللون الأخضر، مشاريع بألوان تعتمد على درجة الأولوية AI
import 'leaflet/dist/leaflet.css';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth-context';
import { Redirect, Link } from 'wouter';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  DollarSign,
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Loader2,
  RefreshCw,
  Users,
} from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';

const ABHA_CENTER: [number, number] = [18.2164, 42.5053];
const ABHA_ZOOM = 12;

interface MosqueMapItem {
  id: number;
  name: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
}

interface ProjectMapItem {
  id: number;
  title: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  aiPriorityScore: number | null;
  progress: number;
}

interface SupervisorPerf {
  id: string;
  name: string;
  supervisorType: string | null;
  totalProjects: number;
  completedProjects: number;
  completionRate: number;
  avgResponseDays: number | null;
}

function getPriorityColor(score: number): string {
  if (score >= 70) return '#ef4444';
  if (score >= 50) return '#f59e0b';
  return '#3b82f6';
}

function formatAmount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}م`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}ك`;
  return String(n);
}

function StatCard({ icon, label, value, sub, color }: { icon: React.ReactNode; label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div className="bg-card rounded-2xl p-4 card-shadow flex items-start gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground leading-tight">{label}</p>
        <p className="text-xl font-bold leading-tight">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function AdminMonitoringPage() {
  const { user } = useAuth();
  const { lang, dir } = useI18n();

  const ChevronBack = dir === 'rtl' ? ArrowRight : ArrowLeft;

  const isAdmin = user?.role === 'admin';

  const { data: monData, isLoading: monLoading, refetch: refetchMon } = useQuery({
    queryKey: ['monitoring-stats'],
    queryFn: api.admin.getMonitoringStats,
    refetchInterval: 60_000,
    enabled: isAdmin,
  });

  const { data: perfData, isLoading: perfLoading, refetch: refetchPerf } = useQuery({
    queryKey: ['supervisor-performance'],
    queryFn: api.admin.getSupervisorPerformance,
    refetchInterval: 60_000,
    enabled: isAdmin,
  });

  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: api.projects.getAll,
  });

  const { data: mosquesData } = useQuery({
    queryKey: ['mosques'],
    queryFn: api.mosques.getAll,
  });

  if (user?.role !== 'admin') return <Redirect to="/dashboard" />;

  const stats = monData?.stats;
  const performance = perfData?.performance || [];
  const projects = projectsData?.projects || [];
  const mosques = mosquesData?.mosques || [];

  const isLoading = monLoading || perfLoading;

  function handleRefresh() {
    refetchMon();
    refetchPerf();
  }

  return (
    <MobileLayout>
      <div className="px-4 py-4 space-y-5 pb-8">

        {/* Header */}
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <button className="w-9 h-9 rounded-xl bg-card flex items-center justify-center card-shadow" data-testid="button-back-monitoring">
              <ChevronBack className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1">
            <h1 className="text-lg font-bold">{lang === 'ar' ? 'لوحة المراقبة' : 'Monitoring Dashboard'}</h1>
            <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'مراقبة النظام لحظياً' : 'Real-time system monitoring'}</p>
          </div>
          <button
            onClick={handleRefresh}
            className="w-9 h-9 rounded-xl bg-card flex items-center justify-center card-shadow"
            data-testid="button-refresh-monitoring"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
          </button>
        </div>

        {/* Loading skeleton */}
        {isLoading && (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        )}

        {/* ── Section 1: Stats Cards ── */}
        {stats && (
          <>
            <div>
              <h2 className="font-semibold text-sm mb-3">{lang === 'ar' ? 'الإحصائيات العامة' : 'General Statistics'}</h2>
              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  icon={<DollarSign className="w-5 h-5 text-emerald-600" />}
                  label={lang === 'ar' ? 'إجمالي التبرعات' : 'Total Donations'}
                  value={`${formatAmount(stats.totalDonationAmount)} ر.س`}
                  sub={`${stats.totalDonations} ${lang === 'ar' ? 'عملية' : 'transactions'}`}
                  color="bg-emerald-100 dark:bg-emerald-900/30"
                />
                <StatCard
                  icon={<Building2 className="w-5 h-5 text-primary" />}
                  label={lang === 'ar' ? 'إجمالي المشاريع' : 'Total Projects'}
                  value={stats.totalProjects}
                  sub={`${stats.completedProjects} ${lang === 'ar' ? 'مكتمل' : 'completed'}`}
                  color="bg-primary/10"
                />
                <StatCard
                  icon={<AlertCircle className="w-5 h-5 text-amber-600" />}
                  label={lang === 'ar' ? 'البلاغات المعلقة' : 'Pending Reports'}
                  value={stats.reportsByStatus.pending}
                  sub={`${stats.reportsByStatus.approved} ${lang === 'ar' ? 'معتمد' : 'approved'} · ${stats.reportsByStatus.rejected} ${lang === 'ar' ? 'مرفوض' : 'rejected'}`}
                  color="bg-amber-100 dark:bg-amber-900/30"
                />
                <StatCard
                  icon={<CheckCircle2 className="w-5 h-5 text-violet-600" />}
                  label={lang === 'ar' ? 'نسبة الإنجاز' : 'Completion Rate'}
                  value={stats.totalProjects > 0 ? `${Math.round((stats.completedProjects / stats.totalProjects) * 100)}%` : '0%'}
                  sub={`${stats.activeProjects} ${lang === 'ar' ? 'نشط' : 'active'} · ${stats.pendingProjects} ${lang === 'ar' ? 'قيد الانتظار' : 'pending'}`}
                  color="bg-violet-100 dark:bg-violet-900/30"
                />
              </div>
            </div>

            {/* ── Section 2: Reports status bar ── */}
            <div className="bg-card rounded-2xl p-4 card-shadow">
              <h2 className="font-semibold text-sm mb-3">{lang === 'ar' ? 'حالة البلاغات' : 'Reports Status'}</h2>
              {(() => {
                const total = stats.reportsByStatus.pending + stats.reportsByStatus.approved + stats.reportsByStatus.rejected;
                if (total === 0) return <p className="text-xs text-muted-foreground text-center py-2">{lang === 'ar' ? 'لا توجد بلاغات' : 'No reports'}</p>;
                return (
                  <div className="space-y-3">
                    {[
                      { label: lang === 'ar' ? 'معلق' : 'Pending', count: stats.reportsByStatus.pending, color: 'bg-amber-500', pct: Math.round((stats.reportsByStatus.pending / total) * 100) },
                      { label: lang === 'ar' ? 'معتمد' : 'Approved', count: stats.reportsByStatus.approved, color: 'bg-emerald-500', pct: Math.round((stats.reportsByStatus.approved / total) * 100) },
                      { label: lang === 'ar' ? 'مرفوض' : 'Rejected', count: stats.reportsByStatus.rejected, color: 'bg-destructive', pct: Math.round((stats.reportsByStatus.rejected / total) * 100) },
                    ].map(item => (
                      <div key={item.label}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">{item.label}</span>
                          <span className="text-xs font-semibold">{item.count} ({item.pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div className={`h-full rounded-full ${item.color} transition-all`} style={{ width: `${item.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* ── Section 3: Projects by location ── */}
            {stats.projectsByLocation.length > 0 && (
              <div className="bg-card rounded-2xl p-4 card-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-primary" />
                  <h2 className="font-semibold text-sm">{lang === 'ar' ? 'المشاريع حسب المنطقة' : 'Projects by Region'}</h2>
                </div>
                <div className="space-y-3">
                  {stats.projectsByLocation.map((loc: { location: string; count: number; avgProgress: number; fundingGoal: number; amountRaised: number }) => (
                    <div key={loc.location}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium truncate flex-1">{loc.location}</span>
                        <span className="text-xs text-muted-foreground shrink-0 mr-2">{loc.count} {lang === 'ar' ? 'مشروع' : 'projects'}</span>
                        <span className="text-xs font-semibold shrink-0">{loc.avgProgress}%</span>
                      </div>
                      <Progress value={loc.avgProgress} className="h-1.5" />
                      <div className="flex justify-between mt-0.5">
                        <span className="text-xs text-muted-foreground">{formatAmount(loc.amountRaised)} / {formatAmount(loc.fundingGoal)} ر.س</span>
                        <span className="text-xs text-muted-foreground">{lang === 'ar' ? 'تمويل' : 'funding'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stats.mosquesByLocation && stats.mosquesByLocation.length > 0 && (
              <div className="bg-card rounded-2xl p-4 card-shadow">
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-green-600" />
                  <h2 className="font-semibold text-sm">{lang === 'ar' ? 'المساجد حسب المنطقة' : 'Mosques by Region'}</h2>
                </div>
                <div className="space-y-2">
                  {stats.mosquesByLocation.map((loc: { location: string; count: number }) => {
                    const maxCount = Math.max(...stats.mosquesByLocation.map((l: { count: number }) => l.count));
                    const pct = maxCount > 0 ? Math.round((loc.count / maxCount) * 100) : 0;
                    return (
                      <div key={loc.location}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium truncate flex-1">{loc.location}</span>
                          <span className="text-xs font-semibold shrink-0 text-green-700">{loc.count} {lang === 'ar' ? 'مسجد' : 'mosques'}</span>
                        </div>
                        <Progress value={pct} className="h-1.5 [&>div]:bg-green-500" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Section 4: Geographic Map ── */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-sm">{lang === 'ar' ? 'الخريطة الجغرافية' : 'Geographic Map'}</h2>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-xs text-muted-foreground">{lang === 'ar' ? 'مسجد' : 'Mosque'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-xs text-muted-foreground">{lang === 'ar' ? 'أولوية عالية' : 'High priority'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="text-xs text-muted-foreground">{lang === 'ar' ? 'أولوية متوسطة' : 'Medium priority'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-xs text-muted-foreground">{lang === 'ar' ? 'أولوية منخفضة' : 'Low priority'}</span>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-border" style={{ height: 300 }}>
            <MapContainer
              center={ABHA_CENTER}
              zoom={ABHA_ZOOM}
              style={{ width: '100%', height: '100%' }}
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Mosque markers */}
              {(mosques as MosqueMapItem[]).filter(m => m.latitude != null && m.longitude != null).map((m) => (
                <CircleMarker
                  key={`mosque-${m.id}`}
                  center={[m.latitude!, m.longitude!]}
                  radius={8}
                  pathOptions={{ fillColor: '#22c55e', color: '#fff', weight: 2, fillOpacity: 0.85 }}
                >
                  <Popup>
                    <div className="text-sm font-semibold">{m.name}</div>
                    <div className="text-xs text-gray-500">{m.location}</div>
                  </Popup>
                </CircleMarker>
              ))}

              {/* Project markers */}
              {(projects as ProjectMapItem[]).filter(p => p.latitude != null && p.longitude != null).map((p) => (
                <CircleMarker
                  key={`project-${p.id}`}
                  center={[p.latitude!, p.longitude!]}
                  radius={7}
                  pathOptions={{ fillColor: getPriorityColor(p.aiPriorityScore || 0), color: '#fff', weight: 2, fillOpacity: 0.9 }}
                >
                  <Popup>
                    <div className="text-sm font-semibold">{p.title}</div>
                    <div className="text-xs text-gray-500">{p.location}</div>
                    <div className="text-xs mt-1">
                      <span className="font-medium">{lang === 'ar' ? 'الأولوية:' : 'Priority:'} </span>
                      <span>{p.aiPriorityScore || 0}/100</span>
                    </div>
                    <div className="text-xs">
                      <span className="font-medium">{lang === 'ar' ? 'التقدم:' : 'Progress:'} </span>
                      <span>{p.progress}%</span>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            {lang === 'ar' ? 'اضغط على أي نقطة لعرض التفاصيل' : 'Tap any marker to see details'}
          </p>
        </div>

        {/* ── Section 5: Supervisor Performance ── */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-sm">{lang === 'ar' ? 'أداء المشرفين' : 'Supervisor Performance'}</h2>
          </div>

          {perfLoading ? (
            <div className="flex items-center justify-center h-20">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : performance.length === 0 ? (
            <div className="bg-card rounded-2xl p-6 text-center card-shadow">
              <Users className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'لا يوجد مشرفون مسجلون' : 'No supervisors registered'}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(performance as SupervisorPerf[]).map((sup, idx) => (
                <div key={sup.id} className="bg-card rounded-2xl p-4 card-shadow" data-testid={`supervisor-perf-${sup.id}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-primary">{idx + 1}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{sup.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {sup.supervisorType === 'construction_supervisor'
                          ? (lang === 'ar' ? 'مشرف بناء' : 'Construction Supervisor')
                          : sup.supervisorType === 'maintenance_supervisor'
                          ? (lang === 'ar' ? 'مشرف صيانة' : 'Maintenance Supervisor')
                          : (lang === 'ar' ? 'مشرف' : 'Supervisor')}
                      </p>
                    </div>
                    <Badge
                      className={`text-xs shrink-0 ${
                        sup.completionRate >= 70 ? 'bg-emerald-500' :
                        sup.completionRate >= 40 ? 'bg-amber-500' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {sup.completionRate}%
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center">
                      <p className="text-lg font-bold text-primary">{sup.totalProjects}</p>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'مشاريع' : 'Projects'}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold text-emerald-600">{sup.completedProjects}</p>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'مكتمل' : 'Done'}</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                        <p className="text-lg font-bold">
                          {sup.avgResponseDays !== null ? sup.avgResponseDays : '—'}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'يوم استجابة' : 'Days resp.'}</p>
                    </div>
                  </div>

                  {sup.totalProjects > 0 && (
                    <div className="mt-3">
                      <div className="flex justify-between mb-1">
                        <span className="text-xs text-muted-foreground">{lang === 'ar' ? 'نسبة الإنجاز' : 'Completion'}</span>
                        <span className="text-xs font-semibold">{sup.completionRate}%</span>
                      </div>
                      <Progress value={sup.completionRate} className="h-1.5" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </MobileLayout>
  );
}
