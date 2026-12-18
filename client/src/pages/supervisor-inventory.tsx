// صفحة المخزون للمشرف: تتبع مواد البناء والتبرعات العينية المستلمة
// تعمل بيانات تجريبية (mock) محلية، قابلة للتطوير مستقبلاً لـ API حقيقي
import { useState } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { Header } from '@/components/mobile/header';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Package, Calendar, CheckCircle2 } from 'lucide-react';

// واجهة عنصر المخزون: اسم، كمية، وحدة قياس، اسم المتبرع، حالة التحقق
interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  donorName: string;
  projectName: string;
  receivedDate: Date;
  status: 'verified' | 'pending';
}

const mockInventory: InventoryItem[] = [
  { id: '1', name: 'Cement (Semen Tiga Roda)', quantity: 20, unit: 'Bags', donorName: 'Al-Imar Company', projectName: 'Al-Noor Mosque', receivedDate: new Date(), status: 'verified' },
  { id: '2', name: 'Steel Reinforcement', quantity: 5, unit: 'Tons', donorName: 'Khair Foundation', projectName: 'Al-Noor Mosque', receivedDate: new Date(Date.now() - 86400000), status: 'verified' },
  { id: '3', name: 'Dulux Exterior Paint', quantity: 12, unit: 'Cans', donorName: 'Fahad Al-Saeed', projectName: 'Al-Noor Mosque', receivedDate: new Date(Date.now() - 86400000), status: 'pending' },
];

export default function SupervisorInventoryPage() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const [inventory, setInventory] = useState(mockInventory);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', quantity: '', unit: '', donorName: '' });

  const handleAddItem = () => {
    if (newItem.name && newItem.quantity && newItem.unit) {
      const item: InventoryItem = {
        id: Date.now().toString(),
        name: newItem.name,
        quantity: parseInt(newItem.quantity),
        unit: newItem.unit,
        donorName: newItem.donorName,
        projectName: 'Al-Noor Mosque',
        receivedDate: new Date(),
        status: 'pending',
      };
      setInventory([item, ...inventory]);
      setNewItem({ name: '', quantity: '', unit: '', donorName: '' });
      setShowAddDialog(false);
      toast({
        title: lang === 'ar' ? 'تم إضافة المادة' : 'Item Added',
        description: lang === 'ar' ? 'تم تسجيل المادة بنجاح' : 'The item has been logged successfully',
      });
    }
  };

  return (
    <MobileLayout>
      <Header title={t('inventoryLog')} showBack />
      
      <div className="px-4 py-4 space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder={lang === 'ar' ? 'بحث في المواد...' : 'Search items...'}
              className="h-12 rounded-xl bg-card border-border pr-12"
              data-testid="input-search"
            />
          </div>
          <Button 
            className="h-12 w-12 rounded-xl gradient-blue border-0 p-0"
            onClick={() => setShowAddDialog(true)}
            data-testid="button-add"
          >
            <Plus className="w-6 h-6" />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-2xl p-4 card-shadow text-center">
            <p className="text-3xl font-bold text-primary">{inventory.length}</p>
            <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'إجمالي المواد' : 'Total Items'}</p>
          </div>
          <div className="bg-card rounded-2xl p-4 card-shadow text-center">
            <p className="text-3xl font-bold text-emerald-500">
              {inventory.filter((i) => i.status === 'verified').length}
            </p>
            <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'تم التحقق' : 'Verified'}</p>
          </div>
        </div>

        <div className="space-y-3">
          {inventory.map((item) => (
            <div key={item.id} className="bg-card rounded-2xl p-4 card-shadow" data-testid={`item-${item.id}`}>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold">{item.name}</h4>
                  <p className="text-sm text-muted-foreground">
                    {lang === 'ar' ? 'من:' : 'From:'} {item.donorName}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <Calendar className="w-3 h-3" />
                    {item.receivedDate.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}
                  </div>
                </div>
                <div className="text-left">
                  <p className="font-bold text-lg">{item.quantity} {item.unit}</p>
                  <Badge 
                    variant="outline"
                    className={`text-xs ${item.status === 'verified' ? 'text-emerald-500 border-emerald-500' : 'text-amber-500 border-amber-500'}`}
                  >
                    {item.status === 'verified' 
                      ? (lang === 'ar' ? 'تم التحقق' : 'Verified')
                      : (lang === 'ar' ? 'معلق' : 'Pending')}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="mobile-container max-w-[400px] rounded-t-3xl">
          <DialogHeader>
            <DialogTitle>{lang === 'ar' ? 'تسجيل مادة جديدة' : 'Log New Item'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{lang === 'ar' ? 'اسم المادة' : 'Item Name'}</label>
              <Input
                placeholder={lang === 'ar' ? 'مثال: أسمنت، حديد...' : 'e.g., Cement, Steel...'}
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="h-12 rounded-xl"
                data-testid="input-item-name"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('quantity')}</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={newItem.quantity}
                  onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                  className="h-12 rounded-xl"
                  data-testid="input-quantity"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{lang === 'ar' ? 'الوحدة' : 'Unit'}</label>
                <Select value={newItem.unit} onValueChange={(v) => setNewItem({ ...newItem, unit: v })}>
                  <SelectTrigger className="h-12 rounded-xl">
                    <SelectValue placeholder={lang === 'ar' ? 'اختر' : 'Select'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bags">{lang === 'ar' ? 'كيس' : 'Bags'}</SelectItem>
                    <SelectItem value="Tons">{lang === 'ar' ? 'طن' : 'Tons'}</SelectItem>
                    <SelectItem value="Units">{lang === 'ar' ? 'وحدة' : 'Units'}</SelectItem>
                    <SelectItem value="Cans">{lang === 'ar' ? 'علبة' : 'Cans'}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{lang === 'ar' ? 'اسم المتبرع' : 'Donor Name'}</label>
              <Input
                placeholder={lang === 'ar' ? 'اسم المتبرع أو الجهة' : 'Donor or organization name'}
                value={newItem.donorName}
                onChange={(e) => setNewItem({ ...newItem, donorName: e.target.value })}
                className="h-12 rounded-xl"
                data-testid="input-donor"
              />
            </div>
            <Button 
              className="w-full h-14 rounded-xl gradient-blue border-0 text-lg font-semibold"
              onClick={handleAddItem}
              disabled={!newItem.name || !newItem.quantity || !newItem.unit}
              data-testid="button-confirm-add"
            >
              <CheckCircle2 className="w-5 h-5 ml-2" />
              {lang === 'ar' ? 'تأكيد الإضافة' : 'Confirm Addition'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </MobileLayout>
  );
}
