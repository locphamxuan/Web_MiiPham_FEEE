'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Plus, Radio, Share2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Alert, Badge, Button, Card, DataTable, Dialog, EmptyState, Field, Input, PageHeader, Select, Switch, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import { CHANNEL_LABEL } from '@/lib/marketing';
import type { SocialAccount } from '@/lib/types';

const connectSchema = z.object({
  channel: z.enum(['FACEBOOK', 'INSTAGRAM', 'ZALO_OA']),
  externalId: z.string().trim().min(1, 'Nhập ID trang/tài khoản').max(100),
  name: z.string().trim().min(1, 'Nhập tên hiển thị').max(200),
  accessToken: z.string().trim().min(10, 'Access token không hợp lệ').max(4000),
  refreshToken: z.string().trim().max(4000),
  tokenExpiresAt: z.string(),
});
type ConnectValues = z.infer<typeof connectSchema>;

function ConnectDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const { register, handleSubmit, formState } = useForm<ConnectValues>({
    resolver: zodResolver(connectSchema),
    defaultValues: { channel: 'FACEBOOK', externalId: '', name: '', accessToken: '', refreshToken: '', tokenExpiresAt: '' },
  });
  const m = useMut(
    (v: ConnectValues) =>
      api('/admin/marketing/accounts', {
        method: 'POST',
        body: { ...v, refreshToken: v.refreshToken || undefined, tokenExpiresAt: v.tokenExpiresAt ? new Date(v.tokenExpiresAt).toISOString() : undefined },
      }),
    { success: 'Đã kết nối kênh', invalidate: [['social-accounts']], onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      title="Kết nối kênh thủ công"
      description="Token được mã hoá trước khi lưu và không bao giờ hiển thị lại."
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
        <Field label="Kênh">
          <Select {...register('channel')}>
            {Object.entries(CHANNEL_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="ID trang / tài khoản" required error={e.externalId?.message}>
          <Input {...register('externalId')} />
        </Field>
        <Field label="Tên hiển thị" required className="sm:col-span-2" error={e.name?.message}>
          <Input {...register('name')} />
        </Field>
        <Field label="Access token" required className="sm:col-span-2" error={e.accessToken?.message}>
          <Textarea rows={3} className="font-mono text-xs" autoComplete="off" {...register('accessToken')} />
        </Field>
        <Field label="Refresh token">
          <Input autoComplete="off" {...register('refreshToken')} />
        </Field>
        <Field label="Token hết hạn">
          <Input type="datetime-local" {...register('tokenExpiresAt')} />
        </Field>
      </form>
    </Dialog>
  );
}

function FacebookDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const [token, setToken] = useState('');
  const m = useMut(() => api<unknown>('/admin/marketing/accounts/facebook', { method: 'POST', body: { userAccessToken: token.trim() } }), {
    success: 'Đã kết nối các Facebook Page (và Instagram liên kết nếu có)',
    invalidate: [['social-accounts']],
    onSuccess: onClose,
  });
  return (
    <Dialog
      open
      onClose={onClose}
      title="Kết nối Facebook / Instagram"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} disabled={token.trim().length < 10} onClick={() => m.mutate()}>
            Kết nối
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Alert tone="info">
          Lấy <strong>User Access Token</strong> từ Graph API Explorer với quyền <code>pages_manage_posts</code>, <code>pages_read_engagement</code> (và{' '}
          <code>instagram_content_publish</code> nếu dùng Instagram). Hệ thống sẽ đổi sang token dài hạn và kết nối mọi Page bạn quản lý.
        </Alert>
        <Field label="User access token" required>
          <Textarea rows={4} className="font-mono text-xs" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

function TokenExpiry({ expiresAt }: Readonly<{ expiresAt: SocialAccount['tokenExpiresAt'] }>) {
  if (!expiresAt) return <span className="text-xs text-muted">Không hết hạn</span>;
  if (new Date(expiresAt) < new Date()) return <Badge tone="red">Hết hạn {formatDate(expiresAt)}</Badge>;
  return <span className="text-xs">Đến {formatDate(expiresAt)}</span>;
}

export default function ChannelsPage() {
  const { can } = useAuth();
  const canConnect = can(Permission.SocialConnect);
  const { data, isLoading } = useQuery({ queryKey: ['social-accounts'], queryFn: () => api<SocialAccount[]>('/admin/marketing/accounts') });
  const [dialog, setDialog] = useState<'manual' | 'facebook' | null>(null);
  const update = useMut((v: { id: string; body: { autoPublish?: boolean; isActive?: boolean } }) => api(`/admin/marketing/accounts/${v.id}`, { method: 'PATCH', body: v.body }), {
    success: 'Đã cập nhật kênh',
    invalidate: [['social-accounts']],
  });

  return (
    <RequirePerm perm={Permission.MarketingRead}>
      <PageHeader
        title="Kênh mạng xã hội"
        description="Trang Facebook, Instagram, Zalo OA dùng để đăng bài"
        actions={
          canConnect && (
            <>
              <Button variant="outline" onClick={() => setDialog('manual')}>
                <Plus className="h-4 w-4" /> Kết nối thủ công
              </Button>
              <Button onClick={() => setDialog('facebook')}>
                <Share2 className="h-4 w-4" /> Kết nối Facebook
              </Button>
            </>
          )
        }
      />
      <Card>
        <DataTable
          rows={data}
          loading={isLoading}
          rowKey={(a) => a.id}
          empty={<EmptyState icon={<Radio className="h-5 w-5" />} title="Chưa kết nối kênh nào" />}
          columns={[
            {
              key: 'n',
              header: 'Kênh',
              render: (a) => (
                <div>
                  <p className="font-medium">{a.name}</p>
                  <p className="text-xs text-muted">
                    {CHANNEL_LABEL[a.channel]} · ID {a.externalId}
                  </p>
                </div>
              ),
            },
            {
              key: 'tk',
              header: 'Token',
              render: (a) => <TokenExpiry expiresAt={a.tokenExpiresAt} />,
            },
            { key: 'p', header: 'Bài đăng', render: (a) => a._count?.posts ?? 0, className: 'tabular-nums' },
            { key: 'c', header: 'Kết nối bởi', render: (a) => <span className="text-xs">{a.connectedBy?.fullName ?? '—'} · {formatDate(a.createdAt)}</span> },
            {
              key: 'auto',
              header: 'Tự động đăng',
              render: (a) => (
                <div className="flex items-center gap-2">
                  <Switch checked={a.autoPublish} disabled={!canConnect} onChange={(v) => update.mutate({ id: a.id, body: { autoPublish: v } })} label="Tự động đăng" />
                  <span className="text-xs text-muted">{a.autoPublish ? 'Bật' : 'Tắt'}</span>
                </div>
              ),
            },
            {
              key: 'act',
              header: 'Hoạt động',
              render: (a) => <Switch checked={a.isActive} disabled={!canConnect} onChange={(v) => update.mutate({ id: a.id, body: { isActive: v } })} label="Kênh hoạt động" />,
            },
          ]}
        />
      </Card>
      <p className="mt-3 text-xs text-muted">
        Tự động đăng: bài AI tạo kèm thời gian đăng và không vi phạm cụm từ cấm sẽ được lên lịch ngay, không cần duyệt. Nên chỉ bật khi đã tin tưởng chất lượng nội dung.
      </p>
      {dialog === 'manual' && <ConnectDialog onClose={() => setDialog(null)} />}
      {dialog === 'facebook' && <FacebookDialog onClose={() => setDialog(null)} />}
    </RequirePerm>
  );
}
