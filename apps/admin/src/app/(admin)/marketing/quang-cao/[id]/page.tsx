'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle2, Flag, Pause, Play, RefreshCw, RotateCcw, Send, ShieldAlert, Trash2, Undo2, XCircle } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { AD_CAMPAIGN_TRANSITIONS, AD_CTA_LABEL, AD_OBJECTIVE_LABEL, Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { StatusTimeline } from '@/components/status-timeline';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Checkbox, ConfirmDialog, DescriptionList, Dialog, LoadingBlock, PageHeader, StatusBadge } from '@/components/ui';
import { AD_EDITABLE, ADS_INVALIDATE, campaignDays, formatCtr, GENDER_LABEL } from '@/lib/ads';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatNumber, formatVnd } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import { useActorName } from '@/lib/staff';
import type { AdCampaign } from '@/lib/types';
import { AdFormFields, type AdFormValues, adFormSchema, AdPreview, campaignToForm, capError, formToUpdateBody } from '../_ad-form';

type Confirm = 'approve' | 'reject' | 'pause' | 'complete' | 'delete' | 'draft';
type SpendMode = 'launch' | 'resume';
type CampaignStatus = AdCampaign['status'];

const EDIT_HINT: Partial<Record<CampaignStatus, string>> = {
  IN_REVIEW: 'Sửa khi đang chờ duyệt vẫn được, người duyệt sẽ thấy bản mới nhất.',
  FAILED: 'Lưu chỉnh sửa sẽ đưa chiến dịch về Nháp.',
};

const isRunning = (s: CampaignStatus) => s === 'ACTIVE' || s === 'PAUSED';

export default function AdCampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const { data: c, isLoading, error } = useQuery({
    queryKey: ['ad-campaign', id],
    queryFn: () => api<AdCampaign>(`/admin/ads/campaigns/${id}`),
    enabled: can(Permission.AdsManage),
  });
  return (
    <RequirePerm perm={Permission.AdsManage}>
      <CampaignLoader c={c} isLoading={isLoading} error={error} />
    </RequirePerm>
  );
}

function CampaignLoader({ c, isLoading, error }: Readonly<{ c: AdCampaign | undefined; isLoading: boolean; error: unknown }>) {
  if (isLoading) return <LoadingBlock />;
  if (error || !c) return <Alert tone="error">{errorMessage(error)}</Alert>;
  return <CampaignView key={`${c.id}-${c.updatedAt}`} c={c} />;
}

type ActionsProps = Readonly<{
  c: AdCampaign;
  canManage: boolean;
  canApprove: boolean;
  dirty: boolean;
  reviewing: boolean;
  syncing: boolean;
  onReview: () => void;
  onSync: () => void;
  onConfirm: (kind: Confirm) => void;
  onSpend: (mode: SpendMode) => void;
}>;

function ReviewActions({ c, canManage, canApprove, dirty, reviewing, onReview, onConfirm, onSpend }: ActionsProps) {
  const next = AD_CAMPAIGN_TRANSITIONS[c.status];
  const s = c.status;
  const canLaunch = canApprove && (s === 'APPROVED' || (s === 'FAILED' && !!c.approvedBy));
  return (
    <>
      {canManage && next.includes('IN_REVIEW') && (
        <Button variant="secondary" disabled={dirty} loading={reviewing} onClick={onReview}>
          <Send className="h-4 w-4" /> Gửi duyệt
        </Button>
      )}
      {canApprove && next.includes('APPROVED') && (
        <Button disabled={dirty} onClick={() => onConfirm('approve')}>
          <CheckCircle2 className="h-4 w-4" /> Duyệt
        </Button>
      )}
      {canApprove && next.includes('REJECTED') && (
        <Button variant="outline" className="text-red-600" disabled={dirty} onClick={() => onConfirm('reject')}>
          <XCircle className="h-4 w-4" /> Từ chối
        </Button>
      )}
      {canLaunch && (
        <Button variant="danger" disabled={dirty} onClick={() => onSpend('launch')}>
          <Play className="h-4 w-4" /> {s === 'FAILED' ? 'Thử chạy lại' : 'Chạy quảng cáo'}
        </Button>
      )}
    </>
  );
}

function RunActions({ c, canManage, canApprove, syncing, onSync, onConfirm, onSpend }: ActionsProps) {
  const s = c.status;
  const running = isRunning(s);
  return (
    <>
      {canManage && s === 'ACTIVE' && (
        <Button variant="secondary" onClick={() => onConfirm('pause')}>
          <Pause className="h-4 w-4" /> Tạm dừng
        </Button>
      )}
      {canApprove && s === 'PAUSED' && (
        <Button onClick={() => onSpend('resume')}>
          <RotateCcw className="h-4 w-4" /> Chạy lại
        </Button>
      )}
      {canManage && running && (
        <Button variant="outline" onClick={() => onConfirm('complete')}>
          <Flag className="h-4 w-4" /> Kết thúc
        </Button>
      )}
      {canManage && c.externalCampaignId && (
        <Button variant="outline" loading={syncing} onClick={onSync}>
          <RefreshCw className="h-4 w-4" /> Cập nhật số liệu
        </Button>
      )}
      {canManage && AD_CAMPAIGN_TRANSITIONS[s].includes('DRAFT') && (
        <Button variant="ghost" onClick={() => onConfirm('draft')}>
          <Undo2 className="h-4 w-4" /> Đưa về nháp
        </Button>
      )}
      {canManage && !running && (
        <Button variant="ghost" className="text-red-600" aria-label="Xoá chiến dịch" onClick={() => onConfirm('delete')}>
          <Trash2 className="h-4 w-4" /> Xoá
        </Button>
      )}
    </>
  );
}

function CampaignActions(props: ActionsProps) {
  return (
    <>
      <ReviewActions {...props} />
      <RunActions {...props} />
    </>
  );
}

function CampaignAlerts({ c, dirty, canApprove }: Readonly<{ c: AdCampaign; dirty: boolean; canApprove: boolean }>) {
  const s = c.status;
  return (
    <div className="mb-4 space-y-3">
      {s === 'FAILED' && c.error && (
        <Alert tone="error" title="Meta báo lỗi khi chạy quảng cáo">
          <p className="break-words">{c.error}</p>
          <p className="mt-1 text-xs">Sửa nội dung sẽ đưa chiến dịch về Nháp để duyệt lại; hoặc “Thử chạy lại” nếu lỗi tạm thời.</p>
        </Alert>
      )}
      {s !== 'FAILED' && c.error && (
        <div className="flex gap-3 rounded-card border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Cảnh báo tuân thủ – người duyệt cần kiểm tra kỹ</p>
            <p className="mt-0.5 break-words">{c.error}</p>
          </div>
        </div>
      )}
      {!c.adAccount.isActive && <Alert tone="warning">Tài khoản quảng cáo này đang bị tắt – không thể chạy chiến dịch.</Alert>}
      {dirty && <Alert tone="info">Bạn có chỉnh sửa chưa lưu. Lưu trước khi gửi duyệt / duyệt / chạy.</Alert>}
      {s === 'APPROVED' && !canApprove && <Alert tone="info">Đã duyệt – chờ người có quyền “Duyệt & chạy quảng cáo” bấm chạy.</Alert>}
    </div>
  );
}

function CampaignContent({ c, hint }: Readonly<{ c: AdCampaign; hint?: string }>) {
  return (
    <>
      <Card>
        <CardHeader title="Nội dung quảng cáo" description={hint} />
        <CardBody>
          <DescriptionList
            items={[
              ['Nội dung chính', <p key="p" className="whitespace-pre-line">{c.primaryText}</p>],
              ['Tiêu đề', c.headline],
              ['Mô tả', c.description || '—'],
              ['Nút CTA', AD_CTA_LABEL[c.callToAction]],
              [
                'Liên kết',
                <a key="l" href={c.link} target="_blank" rel="noreferrer" className="break-all text-brand-700 underline">
                  {c.link}
                </a>,
              ],
            ]}
          />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Đối tượng" />
        <CardBody className="space-y-2 text-sm">
          <p>
            Tuổi <b>{c.targeting?.ageMin}–{c.targeting?.ageMax}</b> · Giới tính <b>{GENDER_LABEL[c.targeting?.genders ?? 'ALL']}</b>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(c.targeting?.interests ?? []).map((i) => (
              <Badge key={i} tone="purple">
                {i}
              </Badge>
            ))}
            {!c.targeting?.interests?.length && <span className="text-muted">Không có sở thích gợi ý</span>}
          </div>
          <p className="text-xs text-muted">Sở thích chỉ là gợi ý cho người duyệt – Meta tự tìm đối tượng phù hợp (Advantage+).</p>
        </CardBody>
      </Card>
    </>
  );
}

function CampaignMetrics({ c }: Readonly<{ c: AdCampaign }>) {
  return (
    <Card>
      <CardHeader title="Hiệu quả" description={c.metricsUpdatedAt ? `Cập nhật ${formatDate(c.metricsUpdatedAt, true)} (tự động mỗi giờ)` : 'Chưa có số liệu'} />
      <CardBody className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(
          [
            ['Chi tiêu', formatVnd(c.metrics?.spend)],
            ['Hiển thị', formatNumber(c.metrics?.impressions)],
            ['Tiếp cận', formatNumber(c.metrics?.reach)],
            ['Click', formatNumber(c.metrics?.clicks)],
            ['CTR', formatCtr(c.metrics)],
            ['CPC', formatVnd(c.metrics?.cpc)],
          ] as const
        ).map(([k, val]) => (
          <div key={k} className="rounded-lg border border-line p-3">
            <p className="text-xs text-muted">{k}</p>
            <p className="mt-0.5 text-lg font-semibold">{val}</p>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}

function AiRationale({ c, rationale }: Readonly<{ c: AdCampaign; rationale: string }>) {
  const gen = c.aiGeneration;
  return (
    <Card>
      <CardHeader title="Lý do AI đề xuất" description={gen ? [gen.provider, gen.model, formatDate(gen.createdAt, true)].join(' · ') : undefined} />
      <CardBody>
        <p className="text-sm whitespace-pre-line">{rationale}</p>
      </CardBody>
    </Card>
  );
}

function CampaignInfo({ c }: Readonly<{ c: AdCampaign }>) {
  return (
    <Card>
      <CardHeader title="Thông tin" />
      <CardBody className="space-y-1 text-xs text-muted">
        <p>
          Tạo bởi {c.createdBy?.fullName ?? (c.aiGenerationId ? 'AI' : '—')} · {formatDate(c.createdAt, true)}
        </p>
        {c.approvedBy && (
          <p>
            Duyệt bởi {c.approvedBy.fullName} · {formatDate(c.approvedAt, true)}
          </p>
        )}
        {c.launchedAt && <p>Chạy trên Meta lúc {formatDate(c.launchedAt, true)}</p>}
        {c.externalCampaignId && <p className="break-all">Meta campaign ID: {c.externalCampaignId}</p>}
      </CardBody>
    </Card>
  );
}

const saveMessage = (before: CampaignStatus, after: CampaignStatus) =>
  before === 'FAILED' && after === 'DRAFT' ? 'Đã lưu – chiến dịch quay về Nháp để duyệt lại' : 'Đã lưu chỉnh sửa';

function CampaignPreview({ c, v, editable }: Readonly<{ c: AdCampaign; v: Partial<AdFormValues>; editable: boolean }>) {
  const daily = Number.isFinite(v.dailyBudget) ? (v.dailyBudget ?? 0) : 0;
  const days = campaignDays(v.startAt ?? '', v.endAt ?? '');
  return (
    <>
      <Card>
        <CardHeader title="Xem trước (Facebook)" description={editable ? 'Cập nhật theo nội dung đang sửa' : undefined} />
        <CardBody>
          <AdPreview
            pageName={c.adAccount.name}
            primaryText={v.primaryText ?? ''}
            imageUrl={v.imageUrl ?? null}
            headline={v.headline ?? ''}
            description={v.description || null}
            callToAction={v.callToAction ?? c.callToAction}
            link={v.link ?? ''}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Ngân sách & lịch chạy" />
        <CardBody>
          <DescriptionList
            items={[
              ['Ngân sách/ngày', <b key="d">{formatVnd(daily)}</b>],
              ['Số ngày', days ? `${days} ngày` : '—'],
              ['Tổng tối đa', <b key="t" className="text-brand-700">{formatVnd(daily * days)}</b>],
              ['Bắt đầu', formatDate(v.startAt ? new Date(v.startAt) : null, true)],
              ['Kết thúc', formatDate(v.endAt ? new Date(v.endAt) : null, true)],
              ['Trần tài khoản', `${formatVnd(c.adAccount.dailyBudgetCap)}/ngày`],
            ]}
          />
          <p className="mt-2 text-xs text-muted">Tổng = ngân sách/ngày × số ngày, chỉ để tham khảo; Meta có thể chi lệch nhẹ từng ngày.</p>
        </CardBody>
      </Card>
    </>
  );
}

function CampaignView({ c }: Readonly<{ c: AdCampaign }>) {
  const router = useRouter();
  const { can } = useAuth();
  const actorName = useActorName();
  const canManage = can(Permission.AdsManage);
  const canApprove = can(Permission.AdsApprove);
  const editable = canManage && AD_EDITABLE.includes(c.status);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [money, setMoney] = useState<SpendMode | null>(null);
  const qc = useQueryClient();
  // A failed launch/resume still changes the campaign (FAILED / back to PAUSED) – refresh and close the dialog.
  const afterSpendError = () => {
    setMoney(null);
    for (const k of ADS_INVALIDATE) void qc.invalidateQueries({ queryKey: k });
  };

  const form = useForm<AdFormValues>({ resolver: zodResolver(adFormSchema), defaultValues: campaignToForm(c) });
  const live = useWatch({ control: form.control });
  const dirty = editable && form.formState.isDirty;
  // What the reviewer sees: unsaved edits when editing, the stored campaign otherwise.
  const v = editable ? { ...campaignToForm(c), ...live } : campaignToForm(c);

  const base = `/admin/ads/campaigns/${c.id}`;
  const save = useMut((vals: AdFormValues) => api<AdCampaign>(base, { method: 'PATCH', body: formToUpdateBody(vals) }), {
    success: (r) => saveMessage(c.status, r.status),
    invalidate: ADS_INVALIDATE,
  });
  const transition = useMut((p: { to: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED'; note?: string }) => api(`${base}/status`, { method: 'POST', body: { status: p.to, note: p.note || undefined } }), {
    success: 'Đã cập nhật trạng thái',
    invalidate: ADS_INVALIDATE,
    onSuccess: () => setConfirm(null),
  });
  const launch = useMut(() => api<AdCampaign>(`${base}/launch`, { method: 'POST' }), { success: 'Quảng cáo đã được tạo trên Meta và bắt đầu chạy', invalidate: ADS_INVALIDATE, onSuccess: () => setMoney(null), onError: afterSpendError });
  const resume = useMut(() => api<AdCampaign>(`${base}/resume`, { method: 'POST' }), { success: 'Đã chạy lại quảng cáo', invalidate: ADS_INVALIDATE, onSuccess: () => setMoney(null), onError: afterSpendError });
  const pause = useMut((note: string) => api(`${base}/pause`, { method: 'POST', body: { note: note || undefined } }), { success: 'Đã tạm dừng quảng cáo', invalidate: ADS_INVALIDATE, onSuccess: () => setConfirm(null) });
  const complete = useMut(() => api(`${base}/complete`, { method: 'POST' }), { success: 'Đã kết thúc chiến dịch', invalidate: ADS_INVALIDATE, onSuccess: () => setConfirm(null) });
  const sync = useMut(() => api(`${base}/sync-metrics`, { method: 'POST' }), { success: 'Đã cập nhật số liệu từ Meta', invalidate: ADS_INVALIDATE });
  const remove = useMut(() => api(base, { method: 'DELETE' }), {
    success: 'Đã xoá chiến dịch',
    invalidate: [['ad-campaigns'], ['ad-accounts']],
    onSuccess: () => router.replace('/marketing/quang-cao'),
  });

  const submit = form.handleSubmit((vals) => {
    const over = capError(vals.dailyBudget, c.adAccount.dailyBudgetCap);
    if (over) return form.setError('dailyBudget', { message: over });
    save.mutate(vals);
  });

  const s = c.status;
  const running = isRunning(s);
  const productNote = c.product ? ` · ${c.product.name}` : '';
  const readOnlyHint = canManage && !running && s !== 'COMPLETED' ? 'Muốn sửa? Bấm “Đưa về nháp” trước (sẽ phải duyệt lại).' : undefined;

  const actions = (
    <CampaignActions
      c={c}
      canManage={canManage}
      canApprove={canApprove}
      dirty={dirty}
      reviewing={transition.isPending && transition.variables?.to === 'IN_REVIEW'}
      syncing={sync.isPending}
      onReview={() => transition.mutate({ to: 'IN_REVIEW' })}
      onSync={() => sync.mutate()}
      onConfirm={setConfirm}
      onSpend={setMoney}
    />
  );

  return (
    <>
      <PageHeader
        back="/marketing/quang-cao"
        title={c.name}
        badge={<StatusBadge kind="ad" status={c.status} />}
        description={`${AD_OBJECTIVE_LABEL[c.objective]} · ${c.adAccount.name} (act_${c.adAccount.externalId})${productNote}`}
        actions={actions}
      />

      <CampaignAlerts c={c} dirty={dirty} canApprove={canApprove} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {editable ? (
            <Card>
              <CardHeader
                title="Nội dung & cài đặt"
                description={EDIT_HINT[s]}
                actions={
                  <Button size="sm" loading={save.isPending} disabled={!form.formState.isDirty} onClick={submit}>
                    Lưu chỉnh sửa
                  </Button>
                }
              />
              <CardBody>
                <form onSubmit={submit} noValidate>
                  <AdFormFields form={form} cap={c.adAccount.dailyBudgetCap} />
                </form>
              </CardBody>
            </Card>
          ) : (
            <CampaignContent c={c} hint={readOnlyHint} />
          )}

          {(c.metrics || c.externalCampaignId) && <CampaignMetrics c={c} />}

          {c.aiRationale && <AiRationale c={c} rationale={c.aiRationale} />}
        </div>

        <div className="space-y-5">
          <CampaignPreview c={c} v={v} editable={editable} />

          <CampaignInfo c={c} />

          <Card>
            <CardHeader title="Lịch sử trạng thái" />
            <CardBody>
              <StatusTimeline history={c.history ?? []} kind="ad" actorName={actorName} />
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'approve'}
        onClose={() => setConfirm(null)}
        title="Duyệt chiến dịch?"
        message={`Ngân sách ${formatVnd(c.dailyBudget)}/ngày × ${campaignDays(c.startAt, c.endAt)} ngày. Duyệt chưa tiêu tiền – cần bấm “Chạy quảng cáo” sau đó.`}
        confirmText="Duyệt"
        loading={transition.isPending}
        reason={{ label: 'Ghi chú (không bắt buộc)' }}
        onConfirm={(note) => transition.mutate({ to: 'APPROVED', note })}
      />
      <ConfirmDialog
        open={confirm === 'reject'}
        onClose={() => setConfirm(null)}
        title="Từ chối chiến dịch?"
        confirmText="Từ chối"
        danger
        loading={transition.isPending}
        reason={{ label: 'Lý do từ chối', required: true, placeholder: 'VD: nội dung có công dụng chưa xác nhận' }}
        onConfirm={(note) => transition.mutate({ to: 'REJECTED', note })}
      />
      <ConfirmDialog
        open={confirm === 'draft'}
        onClose={() => setConfirm(null)}
        title="Đưa chiến dịch về nháp?"
        message={c.approvedBy ? 'Lượt duyệt hiện tại sẽ bị huỷ, cần gửi duyệt lại sau khi sửa.' : undefined}
        confirmText="Đưa về nháp"
        loading={transition.isPending}
        reason={{ label: 'Ghi chú (không bắt buộc)' }}
        onConfirm={(note) => transition.mutate({ to: 'DRAFT', note })}
      />
      <ConfirmDialog
        open={confirm === 'pause'}
        onClose={() => setConfirm(null)}
        title="Tạm dừng quảng cáo?"
        message="Quảng cáo sẽ ngừng chi tiêu trên Meta. Chạy lại cần quyền duyệt quảng cáo."
        confirmText="Tạm dừng"
        loading={pause.isPending}
        reason={{ label: 'Lý do (không bắt buộc)' }}
        onConfirm={(note) => pause.mutate(note)}
      />
      <ConfirmDialog
        open={confirm === 'complete'}
        onClose={() => setConfirm(null)}
        title="Kết thúc chiến dịch?"
        message="Chiến dịch sẽ dừng hẳn trên Meta và không thể chạy lại."
        confirmText="Kết thúc"
        danger
        loading={complete.isPending}
        onConfirm={() => complete.mutate()}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        title="Xoá chiến dịch?"
        message={`Chiến dịch “${c.name}” sẽ bị xoá khỏi danh sách.`}
        confirmText="Xoá"
        danger
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
      {money && (
        <SpendDialog
          c={c}
          mode={money}
          loading={launch.isPending || resume.isPending}
          onClose={() => setMoney(null)}
          onConfirm={() => (money === 'launch' ? launch.mutate() : resume.mutate())}
        />
      )}
    </>
  );
}

/** Strong confirmation before anything that makes Meta spend real money. */
function SpendDialog({ c, mode, loading, onClose, onConfirm }: Readonly<{ c: AdCampaign; mode: SpendMode; loading: boolean; onClose: () => void; onConfirm: () => void }>) {
  const [ack, setAck] = useState(false);
  const days = campaignDays(c.startAt, c.endAt);
  const startsLate = new Date(c.startAt) < new Date();
  return (
    <Dialog
      open
      onClose={onClose}
      size="md"
      title={
        <span className="inline-flex items-center gap-2 text-red-700">
          <Ban className="h-4 w-4" /> {mode === 'launch' ? 'Chạy quảng cáo – sẽ tiêu tiền thật' : 'Chạy lại quảng cáo – sẽ tiêu tiền thật'}
        </span>
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button variant="danger" disabled={!ack} loading={loading} onClick={onConfirm}>
            {mode === 'launch' ? 'Chạy quảng cáo' : 'Chạy lại'}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        <Alert tone="error" title="Meta sẽ trừ tiền từ phương thức thanh toán của tài khoản quảng cáo">
          Quảng cáo được tạo trên Meta và bắt đầu chi tiêu ngay khi đến giờ chạy. Có thể tạm dừng bất kỳ lúc nào.
        </Alert>
        <DescriptionList
          items={[
            ['Chiến dịch', c.name],
            ['Tài khoản', `${c.adAccount.name} (act_${c.adAccount.externalId})`],
            ['Ngân sách/ngày', <b key="d">{formatVnd(c.dailyBudget)}</b>],
            ['Tổng tối đa', <b key="t" className="text-red-700">{formatVnd(c.dailyBudget * days)} ({days} ngày)</b>],
            ['Bắt đầu', startsLate ? `${formatDate(c.startAt, true)} – đã qua, sẽ bắt đầu sau khoảng 5 phút` : formatDate(c.startAt, true)],
            ['Kết thúc', formatDate(c.endAt, true)],
          ]}
        />
        <Checkbox checked={ack} onChange={(e) => setAck(e.target.checked)} label="Tôi đã kiểm tra nội dung, ngân sách, lịch chạy và hiểu rằng quảng cáo sẽ tiêu tiền thật." />
      </div>
    </Dialog>
  );
}
