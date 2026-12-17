'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Send, PenLine } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission, SOCIAL_POST_TRANSITIONS, type SocialPostStatus } from '@b2b/shared';
import { ProductSelect } from '@/components/product-select';
import { StatusTimeline } from '@/components/status-timeline';
import { Alert, Badge, Button, Dialog, Field, Input, LoadingBlock, Select, StatusBadge, TagInput, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useMut } from '@/lib/hooks';
import { formatDate, formatNumber, toDateTimeInput } from '@/lib/format';
import { CHANNEL_LABEL } from '@/lib/marketing';
import { useActorName } from '@/lib/staff';
import type { SocialAccount, SocialMetrics, SocialPost } from '@/lib/types';

export const EDITABLE: SocialPostStatus[] = ['DRAFT', 'AI_GENERATED', 'IN_REVIEW', 'REJECTED', 'FAILED'];
const INVALIDATE = [['social-posts'], ['social-post']];

function useAccounts() {
  return useQuery({ queryKey: ['social-accounts'], queryFn: () => api<SocialAccount[]>('/admin/marketing/accounts') });
}

const TONES = ['Thân thiện, gần gũi', 'Chuyên nghiệp, đáng tin cậy', 'Trẻ trung, năng động', 'Ngắn gọn, tập trung ưu đãi sỉ'];

const genSchema = z.object({
  productId: z.string().min(1, 'Chọn sản phẩm'),
  socialAccountId: z.string().min(1, 'Chọn kênh'),
  tone: z.string(),
  goal: z.string().trim().max(300),
  instructions: z.string().trim().max(800),
  count: z.number().int().min(1).max(5),
  scheduledAt: z.string(),
});
type GenValues = z.infer<typeof genSchema>;

export function GenerateDialog({ onClose, onDone }: Readonly<{ onClose: () => void; onDone: (posts: SocialPost[]) => void }>) {
  const accounts = useAccounts();
  const { register, handleSubmit, control, formState } = useForm<GenValues>({
    resolver: zodResolver(genSchema),
    defaultValues: { productId: '', socialAccountId: '', tone: TONES[0]!, goal: '', instructions: '', count: 3, scheduledAt: '' },
  });
  const m = useMut(
    (v: GenValues) =>
      api<SocialPost[]>('/admin/marketing/posts/generate', {
        method: 'POST',
        body: {
          productId: v.productId,
          socialAccountId: v.socialAccountId,
          goal: v.goal || undefined,
          // The API has no tone field – tone is passed as an extra instruction.
          instructions: [v.tone && `Giọng văn: ${v.tone}.`, v.instructions].filter(Boolean).join(' ').slice(0, 1000) || undefined,
          count: v.count,
          scheduledAt: v.scheduledAt ? new Date(v.scheduledAt).toISOString() : undefined,
        },
      }),
    { success: (p) => `AI đã tạo ${p.length} bản nháp`, invalidate: [...INVALIDATE, ['ai-generations']], onSuccess: onDone },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => m.mutate(v));
  const active = accounts.data?.filter((a) => a.isActive) ?? [];
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <PenLine className="h-4 w-4 text-brand-600" aria-hidden /> Tạo bài đăng bằng AI
        </span>
      }
      description="AI chỉ dùng dữ liệu sản phẩm đã công khai và công dụng đã xác nhận. Bài tạo ra ở trạng thái “AI đã tạo” và cần được duyệt."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            {m.isPending ? 'AI đang viết…' : 'Tạo bài'}
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label="Sản phẩm (đang công khai)" required className="sm:col-span-2" error={e.productId?.message}>
          <Controller control={control} name="productId" render={({ field }) => <ProductSelect value={field.value} onChange={field.onChange} publishedOnly />} />
        </Field>
        <Field label="Kênh đăng" required error={e.socialAccountId?.message} hint={!active.length ? 'Chưa có kênh hoạt động – kết nối ở mục Kênh' : undefined}>
          <Select {...register('socialAccountId')}>
            <option value="">— Chọn kênh —</option>
            {active.map((a) => (
              <option key={a.id} value={a.id}>
                {CHANNEL_LABEL[a.channel]} · {a.name}
                {a.autoPublish ? ' (tự động đăng)' : ''}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Giọng văn">
          <Select {...register('tone')}>
            {TONES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Field>
        <Field label="Mục tiêu bài đăng" className="sm:col-span-2" hint="Mặc định: thu hút chủ shop gửi yêu cầu báo giá / đặt sỉ">
          <Input {...register('goal')} placeholder="VD: giới thiệu sản phẩm mới, đẩy combo thùng 24 chai" />
        </Field>
        <Field label="Yêu cầu thêm" className="sm:col-span-2">
          <Textarea rows={2} {...register('instructions')} />
        </Field>
        <Field label="Số phương án">
          <Select {...register('count', { valueAsNumber: true })}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Thời gian đăng dự kiến" hint="Không bắt buộc – có thể đặt khi lên lịch">
          <Input type="datetime-local" min={toDateTimeInput(new Date())} {...register('scheduledAt')} />
        </Field>
      </form>
    </Dialog>
  );
}

const manualSchema = z.object({
  socialAccountId: z.string().min(1, 'Chọn kênh'),
  productId: z.string(),
  caption: z.string().trim().min(1, 'Nhập nội dung').max(5000),
  hashtags: z.array(z.string()),
  link: z.union([z.literal(''), z.string().url('Liên kết không hợp lệ')]),
  scheduledAt: z.string(),
});
type ManualValues = z.infer<typeof manualSchema>;

export function ManualPostDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const accounts = useAccounts();
  const { register, handleSubmit, control, formState } = useForm<ManualValues>({
    resolver: zodResolver(manualSchema),
    defaultValues: { socialAccountId: '', productId: '', caption: '', hashtags: [], link: '', scheduledAt: '' },
  });
  const m = useMut(
    (v: ManualValues) =>
      api('/admin/marketing/posts', {
        method: 'POST',
        body: {
          socialAccountId: v.socialAccountId,
          productId: v.productId || undefined,
          caption: v.caption,
          hashtags: v.hashtags,
          link: v.link || undefined,
          scheduledAt: v.scheduledAt ? new Date(v.scheduledAt).toISOString() : undefined,
        },
      }),
    { success: 'Đã tạo bài nháp', invalidate: INVALIDATE, onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title="Tạo bài đăng thủ công"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Lưu nháp
          </Button>
        </>
      }
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label="Kênh đăng" required error={e.socialAccountId?.message}>
          <Select {...register('socialAccountId')}>
            <option value="">— Chọn kênh —</option>
            {accounts.data
              ?.filter((a) => a.isActive)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {CHANNEL_LABEL[a.channel]} · {a.name}
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Thời gian đăng dự kiến">
          <Input type="datetime-local" {...register('scheduledAt')} />
        </Field>
        <Field label="Sản phẩm liên quan" className="sm:col-span-2">
          <Controller control={control} name="productId" render={({ field }) => <ProductSelect value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Nội dung" required className="sm:col-span-2" error={e.caption?.message}>
          <Textarea rows={6} {...register('caption')} />
        </Field>
        <Field label="Hashtag" className="sm:col-span-2">
          <Controller control={control} name="hashtags" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} prefix="#" />} />
        </Field>
        <Field label="Liên kết" className="sm:col-span-2" error={e.link?.message}>
          <Input {...register('link')} placeholder="https://..." />
        </Field>
      </form>
    </Dialog>
  );
}

const ACTION: Partial<Record<SocialPostStatus, { label: string; approve?: boolean; variant?: 'primary' | 'secondary' | 'outline' }>> = {
  IN_REVIEW: { label: 'Gửi duyệt', variant: 'secondary' },
  APPROVED: { label: 'Duyệt', approve: true, variant: 'primary' },
  SCHEDULED: { label: 'Lên lịch', approve: true, variant: 'secondary' },
  REJECTED: { label: 'Từ chối', approve: true, variant: 'outline' },
  DRAFT: { label: 'Đưa về nháp', variant: 'outline' },
};

const editSchema = z.object({
  caption: z.string().trim().min(1, 'Nhập nội dung').max(5000),
  hashtags: z.array(z.string()),
  link: z.union([z.literal(''), z.string().url('Liên kết không hợp lệ')]),
  scheduledAt: z.string(),
});
type EditValues = z.infer<typeof editSchema>;

const METRIC_LABEL: Record<Exclude<keyof SocialMetrics, 'source'>, string> = { reach: 'Tiếp cận', reactions: 'Cảm xúc', comments: 'Bình luận', shares: 'Chia sẻ', clicks: 'Lượt bấm', leads: 'Khách tiềm năng' };

function MetricsForm({ post }: Readonly<{ post: SocialPost }>) {
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.keys(METRIC_LABEL).map((k) => [k, post.metrics?.[k as keyof typeof METRIC_LABEL]?.toString() ?? ''])),
  );
  const m = useMut(
    () =>
      api(`/admin/marketing/posts/${post.id}/metrics`, {
        method: 'PUT',
        body: Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0).map(([k, v]) => [k, Number(v)])),
      }),
    { success: 'Đã lưu số liệu', invalidate: INVALIDATE },
  );
  return (
    <div className="rounded-lg border border-line p-3">
      <p className="mb-2 text-sm font-medium">
        Hiệu quả bài đăng{' '}
        {post.metricsUpdatedAt && (
          <span className="text-xs font-normal text-muted">
            · cập nhật {formatDate(post.metricsUpdatedAt, true)}
            {post.metrics?.source === 'manual' ? ' (nhập tay)' : ''}
          </span>
        )}
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {Object.entries(METRIC_LABEL).map(([k, label]) => (
          <Field key={k} label={label}>
            <Input type="number" min={0} className="h-8" value={vals[k]} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} />
          </Field>
        ))}
      </div>
      <div className="mt-2 flex justify-end">
        <Button size="sm" variant="secondary" loading={m.isPending} onClick={() => m.mutate()}>
          Lưu số liệu
        </Button>
      </div>
    </div>
  );
}

export function PostDialog({ postId, onClose }: Readonly<{ postId: string; onClose: () => void }>) {
  const { can } = useAuth();
  const actorName = useActorName();
  const { data: post, isLoading } = useQuery({ queryKey: ['social-post', postId], queryFn: () => api<SocialPost>(`/admin/marketing/posts/${postId}`) });
  return (
    <Dialog open onClose={onClose} size="xl" title="Chi tiết bài đăng" description={post ? `${CHANNEL_LABEL[post.socialAccount.channel]} · ${post.socialAccount.name}` : undefined}>
      {isLoading || !post ? <LoadingBlock /> : <PostBody key={`${post.id}-${post.status}`} post={post} canApprove={can(Permission.MarketingApprove)} canWrite={can(Permission.MarketingWrite)} actorName={actorName} />}
    </Dialog>
  );
}

function PostBody({ post, canApprove, canWrite, actorName }: Readonly<{ post: SocialPost; canApprove: boolean; canWrite: boolean; actorName: ReturnType<typeof useActorName> }>) {
  const editable = canWrite && EDITABLE.includes(post.status);
  const [scheduleAt, setScheduleAt] = useState(toDateTimeInput(post.scheduledAt));
  const [note, setNote] = useState('');
  const { register, handleSubmit, control, formState, reset } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { caption: post.caption, hashtags: post.hashtags, link: post.link ?? '', scheduledAt: toDateTimeInput(post.scheduledAt) },
  });
  const save = useMut(
    (v: EditValues) =>
      api<SocialPost>(`/admin/marketing/posts/${post.id}`, {
        method: 'PATCH',
        body: { caption: v.caption, hashtags: v.hashtags.map((h) => h.replace(/^#/, '')), link: v.link || null, scheduledAt: v.scheduledAt ? new Date(v.scheduledAt).toISOString() : null },
      }),
    { success: 'Đã lưu bài đăng', invalidate: INVALIDATE, onSuccess: (p) => reset({ caption: p.caption, hashtags: p.hashtags, link: p.link ?? '', scheduledAt: toDateTimeInput(p.scheduledAt) }) },
  );
  const transition = useMut(
    async (to: SocialPostStatus) => {
      if (to === 'SCHEDULED') {
        if (!scheduleAt || new Date(scheduleAt) <= new Date()) throw new Error('Vui lòng chọn thời gian đăng trong tương lai');
        const same = post.scheduledAt && toDateTimeInput(post.scheduledAt) === scheduleAt;
        if (!same) {
          if (!EDITABLE.includes(post.status)) throw new Error('Bài đã duyệt không thể đổi giờ đăng. Hãy đưa về nháp, đặt giờ rồi gửi duyệt lại.');
          await api(`/admin/marketing/posts/${post.id}`, { method: 'PATCH', body: { scheduledAt: new Date(scheduleAt).toISOString() } });
        }
      }
      return api(`/admin/marketing/posts/${post.id}/status`, { method: 'POST', body: { status: to, note: note.trim() || undefined } });
    },
    { success: 'Đã cập nhật trạng thái', invalidate: INVALIDATE },
  );
  const publish = useMut(() => api<SocialPost>(`/admin/marketing/posts/${post.id}/publish`, { method: 'POST' }), {
    invalidate: INVALIDATE,
    success: (p) => (p.status === 'PUBLISHED' ? 'Đã đăng bài' : 'Đăng bài thất bại – xem lỗi'),
  });

  const targets = SOCIAL_POST_TRANSITIONS[post.status].filter((s) => ACTION[s] && (!ACTION[s]!.approve || canApprove) && canWrite);
  const canPublish = canApprove && ['APPROVED', 'SCHEDULED', 'FAILED'].includes(post.status) && !!post.approvedBy;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge kind="social" status={post.status} />
          {post.product && <Badge tone="pink">{post.product.name}</Badge>}
          {post.scheduledAt && <span className="text-xs text-muted">Lịch đăng: {formatDate(post.scheduledAt, true)}</span>}
          {post.publishedAt && <span className="text-xs text-muted">Đã đăng: {formatDate(post.publishedAt, true)}</span>}
          {post.externalUrl && (
            <a href={post.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-700 underline">
              Xem bài <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
        {post.error && (
          <Alert tone={post.status === 'FAILED' ? 'error' : 'warning'} title={post.status === 'FAILED' ? `Đăng thất bại (lần thử ${post.attempts})` : 'Lưu ý'}>
            {post.error}
          </Alert>
        )}
        {editable ? (
          <form className="space-y-3" onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
            <Field label="Nội dung" error={formState.errors.caption?.message}>
              <Textarea rows={8} {...register('caption')} />
            </Field>
            <Field label="Hashtag">
              <Controller control={control} name="hashtags" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} prefix="#" />} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Liên kết (CTA)" error={formState.errors.link?.message}>
                <Input {...register('link')} />
              </Field>
              <Field label="Thời gian đăng">
                <Input type="datetime-local" {...register('scheduledAt')} />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={save.isPending} disabled={!formState.isDirty}>
                Lưu chỉnh sửa
              </Button>
            </div>
          </form>
        ) : (
          <div className="rounded-lg border border-line p-3">
            <p className="text-sm whitespace-pre-line">{post.caption}</p>
            {!!post.hashtags.length && <p className="mt-2 text-sm text-brand-700">{post.hashtags.map((h) => `#${h}`).join(' ')}</p>}
            {post.link && <p className="mt-2 truncate text-xs text-muted">{post.link}</p>}
          </div>
        )}
        {!!post.mediaUrls.length && (
          <div className="flex gap-2 overflow-x-auto">
            {post.mediaUrls.map((u) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={u} src={u} alt="" className="h-24 w-24 shrink-0 rounded-lg border border-line object-cover" />
            ))}
          </div>
        )}
        {post.status === 'PUBLISHED' && canWrite && <MetricsForm post={post} />}
        {post.status === 'PUBLISHED' && !canWrite && post.metrics && (
          <p className="text-xs text-muted">
            {Object.entries(METRIC_LABEL)
              .map(([k, l]) => `${l}: ${formatNumber(post.metrics?.[k as keyof typeof METRIC_LABEL] ?? 0)}`)
              .join(' · ')}
          </p>
        )}
      </div>
      <div className="space-y-4">
        {(targets.length > 0 || canPublish) && (
          <div className="space-y-3 rounded-lg border border-line p-3">
            <p className="text-sm font-medium">Quy trình duyệt</p>
            {targets.includes('SCHEDULED') && (
              <Field label="Thời gian lên lịch" hint={post.status === 'APPROVED' ? 'Bài đã duyệt chỉ lên lịch được theo giờ đã đặt trước' : undefined}>
                <Input type="datetime-local" value={scheduleAt} min={toDateTimeInput(new Date())} onChange={(e) => setScheduleAt(e.target.value)} />
              </Field>
            )}
            <Field label="Ghi chú (lưu lịch sử)">
              <Input value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              {targets.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={ACTION[s]!.variant}
                  className={s === 'REJECTED' ? 'text-red-600' : undefined}
                  loading={transition.isPending && transition.variables === s}
                  onClick={() => transition.mutate(s)}
                >
                  {ACTION[s]!.label}
                </Button>
              ))}
              {canPublish && (
                <Button size="sm" loading={publish.isPending} onClick={() => publish.mutate()}>
                  <Send className="h-3.5 w-3.5" /> Đăng ngay
                </Button>
              )}
            </div>
            {!canApprove && <p className="text-xs text-muted">Duyệt, lên lịch và đăng cần quyền duyệt marketing.</p>}
          </div>
        )}
        <div className="text-xs text-muted">
          <p>Tạo bởi {post.createdBy?.fullName ?? '—'} · {formatDate(post.createdAt, true)}</p>
          {post.approvedBy && (
            <p>
              Duyệt bởi {post.approvedBy.fullName} · {formatDate(post.approvedAt, true)}
            </p>
          )}
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Lịch sử</p>
          <StatusTimeline history={post.history ?? []} kind="social" actorName={actorName} />
        </div>
      </div>
    </div>
  );
}
