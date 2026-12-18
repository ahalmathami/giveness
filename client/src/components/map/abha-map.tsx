import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui/badge';
import { Building2, Wrench, AlertCircle } from 'lucide-react';

const constructionIcon = L.divIcon({
  className: 'custom-marker',
  html: `<div style="background: linear-gradient(135deg, #3b82f6, #2563eb); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.5); border: 3px solid white;">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
      <path d="M9 22v-4h6v4"></path>
      <path d="M8 6h.01"></path>
      <path d="M16 6h.01"></path>
      <path d="M12 6h.01"></path>
      <path d="M12 10h.01"></path>
      <path d="M12 14h.01"></path>
      <path d="M16 10h.01"></path>
      <path d="M16 14h.01"></path>
      <path d="M8 10h.01"></path>
      <path d="M8 14h.01"></path>
    </svg>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
});

const maintenanceIcon = L.divIcon({
  className: 'custom-marker',
  html: `<div style="background: linear-gradient(135deg, #f59e0b, #d97706); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.5); border: 3px solid white;">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
    </svg>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
});

const urgentConstructionIcon = L.divIcon({
  className: 'custom-marker',
  html: `<div style="background: linear-gradient(135deg, #3b82f6, #2563eb); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.5); border: 3px solid white; animation: pulse 2s infinite;">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
      <path d="M9 22v-4h6v4"></path>
      <path d="M8 6h.01"></path>
      <path d="M16 6h.01"></path>
      <path d="M12 6h.01"></path>
      <path d="M12 10h.01"></path>
      <path d="M12 14h.01"></path>
      <path d="M16 10h.01"></path>
      <path d="M16 14h.01"></path>
      <path d="M8 10h.01"></path>
      <path d="M8 14h.01"></path>
    </svg>
    <div style="position: absolute; top: -4px; right: -4px; width: 14px; height: 14px; background: #ef4444; border-radius: 50%; border: 2px solid white;"></div>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
});

const urgentMaintenanceIcon = L.divIcon({
  className: 'custom-marker',
  html: `<div style="background: linear-gradient(135deg, #f59e0b, #d97706); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.5); border: 3px solid white; animation: pulse 2s infinite;">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
    </svg>
    <div style="position: absolute; top: -4px; right: -4px; width: 14px; height: 14px; background: #ef4444; border-radius: 50%; border: 2px solid white;"></div>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
});

interface MosqueLocation {
  id: string;
  name: string;
  nameEn: string;
  type: 'construction' | 'maintenance';
  lat: number;
  lng: number;
  status: 'urgent' | 'normal';
  description?: string;
  descriptionEn?: string;
}

const abhaCenter: [number, number] = [18.2164, 42.5053];

const abhaMosques: MosqueLocation[] = [
  { id: 'a1', name: 'مسجد الراجحي', nameEn: 'Al-Rajhi Mosque', type: 'maintenance', lat: 18.2234, lng: 42.5123, status: 'urgent', description: 'يحتاج إصلاح السقف بعد الأمطار', descriptionEn: 'Roof repair needed after rain' },
  { id: 'a2', name: 'مسجد الملك فهد', nameEn: 'King Fahd Mosque', type: 'construction', lat: 18.2164, lng: 42.5053, status: 'normal', description: 'مشروع توسعة القاعة الرئيسية', descriptionEn: 'Main hall expansion project' },
  { id: 'a3', name: 'مسجد التوبة', nameEn: 'Al-Tawba Mosque', type: 'maintenance', lat: 18.2094, lng: 42.4983, status: 'urgent', description: 'صيانة نظام التكييف', descriptionEn: 'AC system maintenance' },
  { id: 'a4', name: 'مسجد النور', nameEn: 'Al-Noor Mosque', type: 'construction', lat: 18.2284, lng: 42.5183, status: 'normal', description: 'بناء مصلى نسائي جديد', descriptionEn: 'New women prayer hall construction' },
  { id: 'a5', name: 'مسجد الإيمان', nameEn: 'Al-Iman Mosque', type: 'maintenance', lat: 18.2044, lng: 42.5103, status: 'normal', description: 'تجديد السجاد والإضاءة', descriptionEn: 'Carpet and lighting renewal' },
  { id: 'a6', name: 'مسجد الهدى', nameEn: 'Al-Huda Mosque', type: 'construction', lat: 18.1994, lng: 42.5203, status: 'urgent', description: 'بناء مسجد جديد في الحي', descriptionEn: 'New mosque construction in the neighborhood' },
  { id: 'a7', name: 'مسجد السلام', nameEn: 'Al-Salam Mosque', type: 'maintenance', lat: 18.2194, lng: 42.4933, status: 'normal', description: 'إصلاح نظام السماعات', descriptionEn: 'Speaker system repair' },
];

export function AbhaMap() {
  const { lang } = useI18n();

  const getIcon = (mosque: MosqueLocation) => {
    if (mosque.type === 'construction') {
      return mosque.status === 'urgent' ? urgentConstructionIcon : constructionIcon;
    }
    return mosque.status === 'urgent' ? urgentMaintenanceIcon : maintenanceIcon;
  };

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        .leaflet-container {
          font-family: 'Cairo', 'Inter', sans-serif;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 12px;
          padding: 0;
        }
        .leaflet-popup-content {
          margin: 0;
        }
      `}</style>
      
      <div className="bg-card rounded-2xl overflow-hidden card-shadow">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">{lang === 'ar' ? 'خريطة مدينة أبها' : 'Abha City Map'}</h3>
            <Badge variant="outline" className="text-xs">
              {abhaMosques.length} {lang === 'ar' ? 'مسجد' : 'mosques'}
            </Badge>
          </div>
        </div>
        
        <MapContainer
          center={abhaCenter}
          zoom={14}
          style={{ height: '350px', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {abhaMosques.map((mosque) => (
            <Marker key={mosque.id} position={[mosque.lat, mosque.lng]} icon={getIcon(mosque)}>
              <Popup>
                <div className="p-3 min-w-[200px]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      mosque.type === 'construction' ? 'bg-blue-100' : 'bg-amber-100'
                    }`}>
                      {mosque.type === 'construction' ? (
                        <Building2 className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Wrench className="w-4 h-4 text-amber-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-sm">{lang === 'ar' ? mosque.name : mosque.nameEn}</p>
                      <div className="flex gap-1">
                        <Badge className={`text-[10px] px-1.5 py-0 ${mosque.type === 'construction' ? 'bg-blue-500' : 'bg-amber-500'}`}>
                          {mosque.type === 'construction' ? (lang === 'ar' ? 'بناء' : 'Build') : (lang === 'ar' ? 'صيانة' : 'Fix')}
                        </Badge>
                        {mosque.status === 'urgent' && (
                          <Badge className="bg-red-500 text-[10px] px-1.5 py-0">
                            {lang === 'ar' ? 'عاجل' : 'Urgent'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600">
                    {lang === 'ar' ? mosque.description : mosque.descriptionEn}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>

        <div className="p-3 bg-muted/50 flex items-center justify-center gap-6 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
              <Building2 className="w-3 h-3 text-white" />
            </div>
            <span>{lang === 'ar' ? 'بناء جديد' : 'Construction'}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center">
              <Wrench className="w-3 h-3 text-white" />
            </div>
            <span>{lang === 'ar' ? 'صيانة' : 'Maintenance'}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span>{lang === 'ar' ? 'عاجل' : 'Urgent'}</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-bold">{lang === 'ar' ? 'قائمة المساجد' : 'Mosque List'}</h3>
        {abhaMosques.map((mosque) => (
          <div key={mosque.id} className="bg-card rounded-xl p-3 card-shadow flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              mosque.type === 'construction' ? 'bg-blue-100' : 'bg-amber-100'
            }`}>
              {mosque.type === 'construction' ? (
                <Building2 className="w-5 h-5 text-blue-600" />
              ) : (
                <Wrench className="w-5 h-5 text-amber-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{lang === 'ar' ? mosque.name : mosque.nameEn}</p>
              <p className="text-xs text-muted-foreground truncate">
                {lang === 'ar' ? mosque.description : mosque.descriptionEn}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge className={`text-xs ${mosque.type === 'construction' ? 'bg-blue-500' : 'bg-amber-500'}`}>
                {mosque.type === 'construction' ? (lang === 'ar' ? 'بناء' : 'Build') : (lang === 'ar' ? 'صيانة' : 'Fix')}
              </Badge>
              {mosque.status === 'urgent' && (
                <Badge className="bg-red-500 text-xs">{lang === 'ar' ? 'عاجل' : '!'}</Badge>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
