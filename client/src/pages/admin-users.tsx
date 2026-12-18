// صفحة إدارة المستخدمين للمدير: عرض جميع المستخدمين مع أدوات الإدارة
// تتضمن: بحث، تغيير الدور، حظر، حذف، ومراجعة طلبات الترقية المعلقة
import { useState } from 'react';
import { MobileLayout } from '@/components/mobile/mobile-layout';
import { useI18n } from '@/lib/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Search, MoreVertical, CheckCircle2, Loader2, XCircle, ArrowUpCircle, AlertTriangle, Ban, Trash2, Phone, CreditCard, FileText, Heart, Calendar } from 'lucide-react';

export default function AdminUsersPage() {
  const { t, lang } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ['users'], queryFn: () => api.users.getAll() });
  const allUsers = (data?.users || []).map((u: any) => ({
    ...u,
    name: `${u.firstName} ${u.secondName} ${u.thirdName}`,
  }));

  const { data: promotionData } = useQuery({
    queryKey: ['promotion-requests'],
    queryFn: () => api.promotionRequests.getAll(),
  });

  const { data: profileStats, isLoading: profileLoading } = useQuery({
    queryKey: ['user-report-stats', profileUserId],
    queryFn: () => api.users.getReportStats(profileUserId!),
    enabled: !!profileUserId,
  });

  const profileUser = profileUserId ? allUsers.find((u: any) => u.id === profileUserId) : null;
  const promotionRequests = (promotionData?.requests || []).filter((r: any) => r.status === 'pending');

  const filteredUsers = allUsers.filter((u: any) => {
    if (!searchQuery) return true;
    return u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
           (u.nationalId || '').includes(searchQuery);
  });

  const promotionMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => api.promotionRequests.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['promotion-requests'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: lang === 'ar' ? 'تم تحديث طلب الترقية' : 'Promotion Request Updated' });
    },
  });

  const warnMutation = useMutation({
    mutationFn: (id: string) => api.users.warn(id),
    onSuccess: () => {
      toast({ title: lang === 'ar' ? 'تم إرسال التنبيه' : 'Warning Sent' });
    },
  });

  const banMutation = useMutation({
    mutationFn: (id: string) => api.users.ban(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({ title: lang === 'ar' ? 'تم حظر المستخدم' : 'User Banned' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.users.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteConfirm(null);
      toast({ title: lang === 'ar' ? 'تم حذف المستخدم' : 'User Deleted' });
    },
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'supervisor':
        return <Badge className="bg-primary text-xs">{t('supervisor')}</Badge>;
      case 'admin':
        return <Badge className="bg-violet-500 text-xs">{t('admin')}</Badge>;
      default:
        return <Badge variant="secondary" className="text-xs">{t('donor')}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <MobileLayout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</p>
          </div>
        </div>
      </MobileLayout>
    );
  }

  return (
    <MobileLayout>
      <div className="px-4 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">{t('userManagement')}</h1>
        </div>

        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder={lang === 'ar' ? 'بحث بالاسم أو الهوية' : 'Search by name or ID'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 rounded-xl bg-card border-border pr-12"
            data-testid="input-search"
          />
        </div>

        <Tabs defaultValue="promotions" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-11 rounded-xl">
            <TabsTrigger value="promotions" className="rounded-lg text-sm">
              {lang === 'ar' ? 'طلبات الترقية' : 'Promotions'} ({promotionRequests.length})
            </TabsTrigger>
            <TabsTrigger value="all" className="rounded-lg text-sm">
              {t('allUsers')} ({allUsers.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="promotions" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{lang === 'ar' ? 'طلبات الترقية إلى مشرف' : 'Supervisor Promotion Requests'}</h3>
            </div>

            {promotionRequests.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                <p className="text-muted-foreground">{lang === 'ar' ? 'لا توجد طلبات ترقية معلقة' : 'No pending promotion requests'}</p>
              </div>
            ) : (
              promotionRequests.map((req: any) => (
                <div key={req.id} className="bg-card rounded-2xl p-4 card-shadow space-y-3" data-testid={`promotion-${req.id}`}>
                  <div className="flex items-center gap-3">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-amber-100 text-amber-700 font-semibold">
                        {req.user?.firstName?.charAt(0) || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">
                          {req.user ? `${req.user.firstName} ${req.user.secondName} ${req.user.thirdName}` : '—'}
                        </h4>
                        <Badge className="bg-amber-500 text-xs">
                          <ArrowUpCircle className="w-3 h-3 mr-1" />
                          {lang === 'ar' ? 'طلب ترقية' : 'Promotion'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{req.user?.nationalId || ''}</p>
                    </div>
                  </div>

                  {req.reason && (
                    <div className="bg-muted/50 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground mb-1">{lang === 'ar' ? 'سبب الطلب:' : 'Reason:'}</p>
                      <p className="text-sm">{req.reason}</p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1 h-10 rounded-xl"
                      data-testid={`reject-promotion-${req.id}`}
                      onClick={() => promotionMutation.mutate({ id: req.id, status: 'rejected' })}
                      disabled={promotionMutation.isPending}
                    >
                      <XCircle className="w-4 h-4 ml-1" />
                      {lang === 'ar' ? 'رفض' : 'Reject'}
                    </Button>
                    <Button
                      className="flex-1 h-10 rounded-xl gradient-blue border-0"
                      data-testid={`approve-promotion-${req.id}`}
                      onClick={() => promotionMutation.mutate({ id: req.id, status: 'approved' })}
                      disabled={promotionMutation.isPending}
                    >
                      <CheckCircle2 className="w-4 h-4 ml-1" />
                      {lang === 'ar' ? 'قبول' : 'Approve'}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="all" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{t('userDirectory')}</h3>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">{lang === 'ar' ? 'لا يوجد مستخدمين' : 'No users found'}</p>
              </div>
            ) : (
              filteredUsers.map((user: any) => (
                <div key={user.id} className="bg-card rounded-2xl p-4 card-shadow flex items-center gap-3" data-testid={`user-${user.id}`}>
                  <button onClick={() => setProfileUserId(user.id)} className="flex-shrink-0" data-testid={`profile-avatar-${user.id}`}>
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                        {user.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                  <div className="flex-1 cursor-pointer" onClick={() => setProfileUserId(user.id)}>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold text-sm">{user.name}</h4>
                      {getRoleBadge(user.role)}
                      {!user.isActive && (
                        <Badge variant="destructive" className="text-xs">{lang === 'ar' ? 'محظور' : 'Banned'}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{user.nationalId}</p>
                  </div>

                  {user.role !== 'admin' && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="text-muted-foreground p-1 hover:text-foreground transition-colors" data-testid={`menu-user-${user.id}`}>
                          <MoreVertical className="w-5 h-5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onClick={() => warnMutation.mutate(user.id)}
                          className="cursor-pointer"
                          data-testid={`warn-${user.id}`}
                        >
                          <AlertTriangle className="w-4 h-4 mr-2 text-amber-500" />
                          {lang === 'ar' ? 'إرسال تنبيه' : 'Send Warning'}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => banMutation.mutate(user.id)}
                          className="cursor-pointer"
                          data-testid={`ban-${user.id}`}
                        >
                          <Ban className="w-4 h-4 mr-2 text-orange-500" />
                          {lang === 'ar' ? 'حظر الحساب' : 'Ban Account'}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteConfirm({ id: user.id, name: user.name })}
                          className="cursor-pointer text-destructive focus:text-destructive"
                          data-testid={`delete-${user.id}`}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          {lang === 'ar' ? 'حذف الحساب' : 'Delete Account'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>

        <p className="text-xs text-center text-muted-foreground pt-4">
          {lang === 'ar'
            ? 'المديرون يمكنهم إدارة الأدوار، الموافقة على طلبات التحقق، وتعطيل الحسابات.'
            : 'Administrators can manage roles, approve verification requests, and deactivate accounts.'}
        </p>
      </div>

      {/* User Profile Dialog */}
      <Dialog open={!!profileUserId} onOpenChange={(open) => { if (!open) setProfileUserId(null); }}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center">
              {lang === 'ar' ? 'ملف المستخدم' : 'User Profile'}
            </DialogTitle>
          </DialogHeader>
          {profileLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : profileStats && profileUser ? (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-2">
                <Avatar className="w-16 h-16">
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-xl">
                    {profileUser.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <h3 className="font-bold text-base text-center" data-testid="text-profile-name">{profileStats.name}</h3>
                <div className="flex gap-2">{getRoleBadge(profileUser.role)}</div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3 bg-muted/50 rounded-xl p-3">
                  <CreditCard className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'رقم الهوية' : 'National ID'}</p>
                    <p className="text-sm font-medium" data-testid="text-profile-nationalid">{profileStats.nationalId}</p>
                  </div>
                </div>
                {profileStats.phone && (
                  <div className="flex items-center gap-3 bg-muted/50 rounded-xl p-3">
                    <Phone className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'رقم الجوال' : 'Phone'}</p>
                      <p className="text-sm font-medium" data-testid="text-profile-phone">{profileStats.phone}</p>
                    </div>
                  </div>
                )}
                {profileStats.joinDate && (
                  <div className="flex items-center gap-3 bg-muted/50 rounded-xl p-3">
                    <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'تاريخ الانضمام' : 'Joined'}</p>
                      <p className="text-sm font-medium" data-testid="text-profile-joindate">{new Date(profileStats.joinDate).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="text-center bg-primary/5 rounded-xl p-3">
                  <FileText className="w-4 h-4 text-primary mx-auto mb-1" />
                  <p className="text-lg font-bold text-primary" data-testid="text-profile-reports">{profileStats.totalReports}</p>
                  <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'بلاغات' : 'Reports'}</p>
                </div>
                <div className="text-center bg-emerald-500/5 rounded-xl p-3">
                  <Heart className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                  <p className="text-lg font-bold text-emerald-600" data-testid="text-profile-donations">{profileStats.totalDonations}</p>
                  <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'تبرعات' : 'Donations'}</p>
                </div>
                <div className="text-center bg-blue-500/5 rounded-xl p-3">
                  <p className="text-lg font-bold text-blue-600" data-testid="text-profile-amount">{profileStats.totalDonationAmount.toLocaleString()}</p>
                  <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'ر.س' : 'SAR'}</p>
                </div>
              </div>

              <Button
                variant="outline"
                className="w-full rounded-xl"
                onClick={() => setProfileUserId(null)}
                data-testid="button-close-profile"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-center">
              {lang === 'ar' ? 'تأكيد حذف الحساب' : 'Confirm Account Deletion'}
            </DialogTitle>
            <DialogDescription className="text-center">
              {lang === 'ar'
                ? `هل أنت متأكد من حذف حساب "${deleteConfirm?.name}"؟ هذا الإجراء لا يمكن التراجع عنه.`
                : `Are you sure you want to delete "${deleteConfirm?.name}"? This action cannot be undone.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-2">
            <Button
              variant="outline"
              className="flex-1 rounded-xl"
              onClick={() => setDeleteConfirm(null)}
              data-testid="button-cancel-delete"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button
              variant="destructive"
              className="flex-1 rounded-xl"
              onClick={() => deleteConfirm && deleteMutation.mutate(deleteConfirm.id)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  {lang === 'ar' ? 'حذف' : 'Delete'}
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </MobileLayout>
  );
}
