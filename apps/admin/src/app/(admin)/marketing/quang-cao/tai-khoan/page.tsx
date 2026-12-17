'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, OctagonX, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Alert, Badge, Button, Card, ConfirmDialog, DataTable, Dialog, EmptyState, Field, Input, PageHeader, Switch } from '@/components/ui';
import { AD_ACCOUNTS_KEY, ADS_INVALIDATE, useAdAccounts } from '@/lib/ads';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatVnd } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { AdAccount } from '@/lib/types';

const digits = (msg: string) => z.string().trim().regex(/^\d{5,25}$/, msg);
const cap = z.number({ error: 'Nhập trần ngân sách' }).int('Số nguyên').positive('Phải lớn hơn 0').max(1_000_000_000, 'Tối đa 1 tỷ/ngày');
const stripAct = (v: string) => v.trim().replace(/^act_/i, '');

const connectSchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên').max(200),
  externalId: digits('ID tài khoản quảng cáo chỉ gồm chữ số (bỏ tiền tố act_)'),
  pageId: digits('ID Fanpage chỉ gồm chữ số'),
  accessToken: z.string().trim().min(10, 'Access token không hợp lệ').max(4000),
  dailyBudgetCap: cap,
});
type ConnectValues = z.infer<typeof connectSchema>;

const editSchema = z.object({
  name: z.string().trim().min(1, 'Nhập tên').max(200),
  dailyBudgetCap: cap,
  isActive: z.boolean(),
  accessToken: z.union([z.literal(''), z.string().trim().min(10, 'Access token không hợp lệ').max(4000)]),
});
type EditValues = z.infer<typeof editSchema>;

type PauseResult = { paused: number; failed: { id: string; error: string }[] };
const running = (a: AdAccount) => a._count?.campaigns ?? 0;

function ConnectDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const { register, handleSubmit, formState } = useForm<ConnectValues>({
    resolver: zodResolver(connectSchema),
    defaultValues: { name: '', externalId: '', pageId: '', accessToken: '', dailyBudgetCap: 500_000 },
  });
  const m = useMut((v: ConnectValues) => api('/admin/ads/accounts', { method: 'POST', body: v }), { success: 'Đã kết nối tài khoản quảng cáo', invalidate: [AD_ACCOUNTS_KEY], onSuccess: onClose });
  const e = formState.errors;
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title="Kết nối tài khoản quảng cáo Meta"
      description="Token được mã hoá khi lưu và không bao giờ hiển thị lại. Trần ngân sách là tổng ngân sách/ngày tối đa của mọi chiến dịch đang chạy trên tài khoản."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Kết nối
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label="Tên hiển thị" required className="sm:col-span-2" error={e.name?.message}>
          <Input {...register('name')} placeholder="VD: TK quảng cáo chính" />
        </Field>
        <Field label="ID tài khoản quảng cáo" required error={e.externalId?.message} hint="Dạng act_123… – có thể dán cả tiền tố act_">
          <Input {...register('externalId', { setValueAs: (v: string) => stripAct(v ?? '') })} inputMode="numeric" />
        </Field>
        <Field label="ID Fanpage" required error={e.pageId?.message}>
          <Input {...register('pageId')} inputMode="numeric" />
        </Field>
        <Field label="Access token (System User)" required className="sm:col-span-2" error={e.accessToken?.message} hint="Cần quyền ads_management, pages_read_engagement">
          <Input type="password" autoComplete="off" {...register('accessToken')} />
        </Field>
        <Field label="Trần ngân sách/ngày (VND)" required error={e.dailyBudgetCap?.message}>
          <Input type="number" min={1} step={10000} {...register('dailyBudgetCap', { valueAsNumber: true })} />
        </Field>
      </form>
    </Dialog>
  );
}

function EditDialog({ account, onClose }: Readonly<{ account: AdAccount; onClose: () => void }>) {
  const { register, handleSubmit, control, formState } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: account.name, dailyBudgetCap: account.dailyBudgetCap, isActive: account.isActive, accessToken: '' },
  });
  const m = useMut(
    (v: EditValues) =>
      api(`/admin/ads/accounts/${account.id}`, {
        method: 'PATCH',
        body: { name: v.name, dailyBudgetCap: v.dailyBudgetCap, isActive: v.isActive, accessToken: v.accessToken || undefined },
      }),
    { success: 'Đã cập nhật tài khoản', invalidate: ADS_INVALIDATE, onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Sửa tài khoản ${account.name}`}
      description={`act_${account.externalId} · Fanpage ${account.pageId}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Lưu
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit} noValidate>
        <Field label="Tên hiển thị" required error={e.name?.message}>
          <Input {...register('name')} />
        </Field>
        <Field label="Trần ngân sách/ngày (VND)" required error={e.dailyBudgetCap?.message} hint={running(account) ? 'Hạ trần không tự dừng chiến dịch đang chạy, nhưng chặn chạy thêm/chạy lại vượt trần.' : undefined}>
          <Input type="number" min={1} step={10000} {...register('dailyBudgetCap', { valueAsNumber: true })} />
        </Field>
        <Controller control={control} name="isActive" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Đang hoạt động (tắt = không tạo/chạy chiến dịch mới)" />} />
        <Field label="Access token mới" error={e.accessToken?.message} hint="Để trống nếu giữ token hiện tại">
          <Input type="password" autoComplete="off" {...register('accessToken')} />
        </Field>
      </form>
    </Dialog>
  );
}

export default function AdAccountsPage() {
  const { can } = useAuth();
  const { data, isLoading } = useAdAccounts();
  const [connect, setConnect] = useState(false);
  const [edit, setEdit] = useState<AdAccount | null>(null);
  const [stop, setStop] = useState<AdAccount | 'all' | null>(null);
  const withRunning = (data ?? []).filter((a) => running(a) > 0);
  const totalRunning = withRunning.reduce((s, a) => s + running(a), 0);
  let stopMessage: string | undefined;
  if (stop === 'all') stopMessage = `Tạm dừng ngay ${totalRunning} chiến dịch đang chạy trên ${withRunning.length} tài khoản. Chạy lại từng chiến dịch cần quyền duyệt quảng cáo.`;
  else if (stop) stopMessage = `Tạm dừng ngay ${running(stop)} chiến dịch đang chạy trên “${stop.name}”. Chạy lại từng chiến dịch cần quyền duyệt quảng cáo.`;

  const pauseAll = useMut(
    async (targets: AdAccount[]) => {
      const res: PauseResult = { paused: 0, failed: [] };
      for (const a of targets) {
        const r = await api<PauseResult>(`/admin/ads/accounts/${a.id}/pause-all`, { method: 'POST' });
        res.paused += r.paused;
        res.failed.push(...r.failed);
      }
      return res;
    },
    {
      invalidate: ADS_INVALIDATE,
      onSuccess: (r) => {
        setStop(null);
        if (r.failed.length) toast.error(`Đã dừng ${r.paused} chiến dịch, ${r.failed.length} chiến dịch dừng thất bại: ${r.failed.map((f) => f.error).join('; ').slice(0, 300)}`);
        else toast.success(`Đã dừng ${r.paused} chiến dịch`);
      },
    },
  );

  return (
    <RequirePerm perm={Permission.AdsManage}>
      <PageHeader
        back="/marketing/quang-cao"
        title="Tài khoản quảng cáo"
        description="Mỗi tài khoản có trần tổng ngân sách/ngày; hệ thống chặn chạy chiến dịch nếu tổng vượt trần."
        actions={
          <>
            {can(Permission.AdsApprove, Permission.SocialConnect) && (
              <Button variant="outline" onClick={() => setConnect(true)}>
                <Plus className="h-4 w-4" /> Kết nối tài khoản
              </Button>
            )}
            <Button variant="danger" disabled={!totalRunning} onClick={() => setStop('all')}>
              <OctagonX className="h-4 w-4" /> Dừng khẩn cấp tất cả
            </Button>
          </>
        }
      />
      {totalRunning > 0 && (
        <Alert tone="warning" className="mb-4">
          Đang có {totalRunning} chiến dịch chạy và tiêu tiền trên {withRunning.length} tài khoản.
        </Alert>
      )}
      <Card>
        <DataTable
          rows={data}
          loading={isLoading}
          rowKey={(a) => a.id}
          empty={<EmptyState icon={<KeyRound className="h-5 w-5" />} title="Chưa kết nối tài khoản quảng cáo" />}
          columns={[
            {
              key: 'n',
              header: 'Tài khoản',
              render: (a) => (
                <div>
                  <p className="font-medium">{a.name}</p>
                  <p className="text-xs text-muted">
                    Kết nối {formatDate(a.createdAt)}
                    {a.connectedBy ? ` bởi ${a.connectedBy.fullName}` : ''}
                  </p>
                </div>
              ),
            },
            { key: 'x', header: 'Ad account ID', render: (a) => <span className="font-mono text-xs">act_{a.externalId}</span> },
            { key: 'p', header: 'Fanpage ID', render: (a) => <span className="font-mono text-xs">{a.pageId}</span> },
            { key: 'c', header: 'Trần/ngày', className: 'text-right whitespace-nowrap', headerClassName: 'text-right', render: (a) => formatVnd(a.dailyBudgetCap) },
            {
              key: 'u',
              header: 'Đang dùng / còn trống',
              className: 'text-right whitespace-nowrap',
              headerClassName: 'text-right',
              render: (a) => (
                <span>
                  {formatVnd(a.runningDailyBudget ?? 0)} <span className="text-muted">/</span>{' '}
                  <span className={(a.remainingDailyBudget ?? a.dailyBudgetCap) === 0 ? 'font-medium text-red-600' : 'text-green-700'}>{formatVnd(a.remainingDailyBudget ?? a.dailyBudgetCap)}</span>
                </span>
              ),
            },
            { key: 'r', header: 'Đang chạy', className: 'text-center', headerClassName: 'text-center', render: (a) => (running(a) ? <Badge tone="green">{running(a)}</Badge> : <span className="text-muted">0</span>) },
            { key: 's', header: 'Trạng thái', render: (a) => (a.isActive ? <Badge tone="green">Hoạt động</Badge> : <Badge>Đã tắt</Badge>) },
            {
              key: 'act',
              header: '',
              className: 'text-right',
              render: (a) => (
                <div className="flex justify-end gap-1">
                  {can(Permission.AdsApprove) && (
                    <Button size="sm" variant="ghost" onClick={() => setEdit(a)}>
                      <Pencil className="h-3.5 w-3.5" /> Sửa
                    </Button>
                  )}
                  {running(a) > 0 && (
                    <Button size="sm" variant="danger" onClick={() => setStop(a)}>
                      <OctagonX className="h-3.5 w-3.5" /> Dừng khẩn cấp
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>
      {connect && <ConnectDialog onClose={() => setConnect(false)} />}
      {edit && <EditDialog account={edit} onClose={() => setEdit(null)} />}
      <ConfirmDialog
        open={!!stop}
        onClose={() => setStop(null)}
        danger
        title={stop === 'all' ? 'Dừng khẩn cấp TẤT CẢ quảng cáo?' : 'Dừng khẩn cấp quảng cáo của tài khoản này?'}
        message={stopMessage}
        confirmText="Dừng ngay"
        loading={pauseAll.isPending}
        onConfirm={() => stop && pauseAll.mutate(stop === 'all' ? withRunning : [stop])}
      />
    </RequirePerm>
  );
}
