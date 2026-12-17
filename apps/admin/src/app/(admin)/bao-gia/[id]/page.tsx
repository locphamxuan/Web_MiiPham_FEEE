'use client';
import { useQuery } from '@tanstack/react-query';
import { ArrowRightLeft, Copy, FilePlus2, Pencil, Send } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Permission, RFQ_STATUS_LABEL, RFQ_TRANSITIONS, type RfqStatus } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { StatusTimeline } from '@/components/status-timeline';
import {
  Alert, Button, Card, CardBody, CardHeader, ConfirmDialog, DataTable, DescriptionList, Dialog, Field, LoadingBlock, PageHeader, Select, StatusBadge, Textarea,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { nullify } from '@/lib/catalog';
import { formatDate, formatNumber, formatVnd, WEB_URL } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import { useActorName, useStaffList } from '@/lib/staff';
import type { Quote, Rfq } from '@/lib/types';
import { ConvertDialog, CreateQuoteDialog, QuoteLinkDialog } from './_quote-dialogs';

type ManualStatus = 'REVIEWING' | 'REJECTED' | 'CLOSED';
const MANUAL: ManualStatus[] = ['REVIEWING', 'REJECTED', 'CLOSED'];
const STATUS_ACTION: Record<ManualStatus, string> = { REVIEWING: 'Tiếp nhận xử lý', REJECTED: 'Từ chối', CLOSED: 'Đóng yêu cầu' };

function NoteDialog({ rfq, onClose }: Readonly<{ rfq: Rfq; onClose: () => void }>) {
  const staff = useStaffList();
  const [assignedToId, setAssignedToId] = useState(rfq.assignedToId ?? '');
  const [note, setNote] = useState(rfq.internalNote ?? '');
  const m = useMut(
    () => api(`/admin/rfqs/${rfq.id}`, { method: 'PATCH', body: { internalNote: nullify(note), ...(staff.data ? { assignedToId: assignedToId || null } : {}) } }),
    { success: 'Đã cập nhật', invalidate: [['rfq', rfq.id], ['rfqs']], onSuccess: onClose },
  );
  return (
    <Dialog
      open
      onClose={onClose}
      title="Phân công & ghi chú nội bộ"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={() => m.mutate()}>
            Lưu
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Nhân viên phụ trách" hint={!staff.data ? 'Cần quyền quản lý nhân viên để xem danh sách phân công' : undefined}>
          <Select value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)} disabled={!staff.data}>
            <option value="">— Chưa phân công —</option>
            {rfq.assignedTo && !staff.data && <option value={rfq.assignedTo.id}>{rfq.assignedTo.fullName}</option>}
            {staff.data
              ?.filter((s) => s.isActive)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.role.name})
                </option>
              ))}
          </Select>
        </Field>
        <Field label="Ghi chú nội bộ" hint="Khách không nhìn thấy">
          <Textarea rows={5} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

function QuoteCard({ q, rfq, canWrite, onSent }: Readonly<{ q: Quote; rfq: Rfq; canWrite: boolean; onSent: (link: string) => void }>) {
  const [confirmSend, setConfirmSend] = useState(false);
  const send = useMut(() => api<Quote>(`/admin/quotes/${q.id}/send`, { method: 'POST' }), {
    success: 'Đã gửi báo giá cho khách',
    invalidate: [['rfq', rfq.id], ['rfqs']],
    onSuccess: (res) => {
      setConfirmSend(false);
      onSent(res.link ?? `${WEB_URL}/bao-gia/${res.acceptToken}`);
    },
  });
  const link = `${WEB_URL}/bao-gia/${q.acceptToken}`;
  const expired = new Date(q.validUntil) < new Date();
  return (
    <div className="rounded-lg border border-line">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/60 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{q.code}</span>
          <StatusBadge kind="quote" status={q.status} />
          <span className={`text-xs ${expired ? 'text-red-600' : 'text-muted'}`}>Hiệu lực đến {formatDate(q.validUntil)}</span>
          {q.sentAt && <span className="text-xs text-muted">· Gửi {formatDate(q.sentAt, true)}</span>}
        </div>
        <div className="flex gap-2">
          {q.status !== 'DRAFT' && (
            <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Đã sao chép link báo giá'))}>
              <Copy className="h-3.5 w-3.5" /> Link khách
            </Button>
          )}
          {q.status === 'DRAFT' && canWrite && ['NEW', 'REVIEWING', 'QUOTED'].includes(rfq.status) && (
            <Button size="sm" onClick={() => setConfirmSend(true)}>
              <Send className="h-3.5 w-3.5" /> Gửi báo giá
            </Button>
          )}
        </div>
      </div>
      <DataTable
        rows={q.items}
        rowKey={(i) => i.id}
        columns={[
          { key: 'p', header: 'Sản phẩm', render: (i) => <span>{i.productName} <span className="text-xs text-muted">({i.sku} · {i.variantName})</span></span> },
          { key: 'q', header: 'SL', render: (i) => formatNumber(i.qty), className: 'text-right tabular-nums', headerClassName: 'text-right' },
          { key: 'u', header: 'Đơn giá', render: (i) => formatVnd(i.unitPrice), className: 'text-right tabular-nums', headerClassName: 'text-right' },
          { key: 't', header: 'Thành tiền', render: (i) => formatVnd(i.lineTotal), className: 'text-right tabular-nums', headerClassName: 'text-right' },
        ]}
      />
      <div className="flex flex-wrap justify-between gap-3 border-t border-line px-4 py-2.5 text-sm">
        <div className="max-w-md text-xs text-muted">
          {q.note && <p>Ghi chú: {q.note}</p>}
          {q.terms && <p className="whitespace-pre-line">Điều khoản: {q.terms}</p>}
        </div>
        <div className="text-right text-xs">
          <p>
            Tạm tính <span className="tabular-nums">{formatVnd(q.subtotal)}</span> · Vận chuyển <span className="tabular-nums">{formatVnd(q.shippingFee)}</span>
          </p>
          <p className="text-sm font-semibold">Tổng {formatVnd(q.total)}</p>
        </div>
      </div>
      <ConfirmDialog
        open={confirmSend}
        onClose={() => setConfirmSend(false)}
        onConfirm={() => send.mutate()}
        loading={send.isPending}
        title={`Gửi báo giá ${q.code}?`}
        message={rfq.email ? `Khách sẽ nhận email tại ${rfq.email} kèm link xem và chấp nhận báo giá.` : 'Yêu cầu không có email – sau khi gửi, hãy sao chép link gửi cho khách.'}
        confirmText="Gửi báo giá"
      />
    </div>
  );
}

export default function RfqDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useAuth();
  const actorName = useActorName();
  const { data: r, isLoading, error } = useQuery({ queryKey: ['rfq', id], queryFn: () => api<Rfq>(`/admin/rfqs/${id}`) });
  const [status, setStatus] = useState<ManualStatus | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const change = useMut((v: { to: ManualStatus; note: string }) => api(`/admin/rfqs/${id}/status`, { method: 'POST', body: { status: v.to, note: v.note || undefined } }), {
    success: (_, v) => `Đã chuyển sang "${RFQ_STATUS_LABEL[v.to]}"`,
    invalidate: [['rfq', id], ['rfqs'], ['dashboard']],
    onSuccess: () => setStatus(null),
  });

  if (isLoading) return <LoadingBlock />;
  if (error || !r) return <Alert tone="error">{errorMessage(error)}</Alert>;

  const canWrite = can(Permission.RfqWrite);
  const manual = RFQ_TRANSITIONS[r.status].filter((s: RfqStatus): s is ManualStatus => (MANUAL as string[]).includes(s));
  const canQuote = canWrite && ['NEW', 'REVIEWING', 'QUOTED'].includes(r.status);
  const assigneeNote = r.assignedTo ? ` · Phụ trách: ${r.assignedTo.fullName}` : '';
  const convertible = r.quotes.filter((q) => q.status === 'SENT' || q.status === 'ACCEPTED');
  const canConvert = can(Permission.RfqWrite, Permission.OrderWrite) && ['QUOTED', 'CUSTOMER_CONFIRMED'].includes(r.status) && convertible.length > 0;

  return (
    <RequirePerm perm={Permission.RfqRead}>
      <PageHeader
        back="/bao-gia"
        title={`Yêu cầu ${r.code}`}
        badge={<StatusBadge kind="rfq" status={r.status} />}
        description={`Gửi lúc ${formatDate(r.createdAt, true)}${assigneeNote}`}
        actions={
          <>
            {canWrite &&
              manual.map((s) => (
                <Button key={s} variant={s === 'REVIEWING' ? 'secondary' : 'outline'} className={s === 'REJECTED' ? 'text-red-600' : undefined} onClick={() => setStatus(s)}>
                  {STATUS_ACTION[s]}
                </Button>
              ))}
            {canQuote && (
              <Button variant={r.quotes.length ? 'outline' : 'primary'} onClick={() => setQuoteOpen(true)}>
                <FilePlus2 className="h-4 w-4" /> {r.quotes.length ? 'Báo giá mới' : 'Lập báo giá'}
              </Button>
            )}
            {canConvert && (
              <Button onClick={() => setConvertOpen(true)}>
                <ArrowRightLeft className="h-4 w-4" /> Chuyển thành đơn
              </Button>
            )}
          </>
        }
      />
      {r.orders.length > 0 && (
        <Alert tone="success" className="mb-4" title="Đã tạo đơn hàng">
          {r.orders.map((o) => (
            <Link key={o.id} href={`/don-hang/${o.id}`} className="mr-3 font-medium underline">
              {o.code} ({formatVnd(o.total)})
            </Link>
          ))}
        </Alert>
      )}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader title="Sản phẩm khách yêu cầu" />
            <DataTable
              rows={r.items}
              rowKey={(i) => i.id}
              columns={[
                {
                  key: 'p',
                  header: 'Sản phẩm',
                  render: (i) => (
                    <div>
                      <p className="font-medium">{i.productName}</p>
                      <p className="text-xs text-muted">
                        {i.sku} · {i.variantName}
                      </p>
                    </div>
                  ),
                },
                { key: 'q', header: 'Số lượng', render: (i) => formatNumber(i.qty), className: 'text-right tabular-nums', headerClassName: 'text-right' },
                { key: 'n', header: 'Ghi chú', render: (i) => <span className="text-xs text-muted">{i.note ?? '—'}</span> },
              ]}
            />
            {r.note && (
              <div className="border-t border-line px-5 py-3 text-sm">
                <span className="text-muted">Lời nhắn của khách: </span>
                <span className="whitespace-pre-line">{r.note}</span>
              </div>
            )}
          </Card>
          <Card>
            <CardHeader title="Báo giá" description={r.quotes.length ? `${r.quotes.length} báo giá` : undefined} />
            <CardBody className="space-y-4">
              {!r.quotes.length ? <p className="text-sm text-muted">Chưa có báo giá nào.</p> : r.quotes.map((q) => <QuoteCard key={q.id} q={q} rfq={r} canWrite={canWrite} onSent={setLink} />)}
            </CardBody>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Khách hàng"
              actions={
                r.customer && (
                  <Link href={`/khach-hang/${r.customer.id}`} className="text-xs font-medium text-brand-600 hover:underline">
                    Hồ sơ khách
                  </Link>
                )
              }
            />
            <CardBody>
              <DescriptionList
                items={[
                  ['Họ tên', r.fullName],
                  ['Điện thoại', r.phone],
                  ['Email', r.email],
                  ['Doanh nghiệp', r.companyName],
                  ['Mã số thuế', r.taxCode],
                ]}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader
              title="Nội bộ"
              actions={
                canWrite && (
                  <Button size="sm" variant="ghost" onClick={() => setNoteOpen(true)}>
                    <Pencil className="h-3.5 w-3.5" /> Sửa
                  </Button>
                )
              }
            />
            <CardBody>
              <DescriptionList
                items={[
                  ['Phụ trách', r.assignedTo?.fullName ?? 'Chưa phân công'],
                  ['Ghi chú', r.internalNote && <span className="whitespace-pre-line">{r.internalNote}</span>],
                ]}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Lịch sử trạng thái" />
            <CardBody>
              <StatusTimeline history={r.history} kind="rfq" actorName={actorName} />
            </CardBody>
          </Card>
        </div>
      </div>
      <ConfirmDialog
        open={!!status}
        onClose={() => setStatus(null)}
        onConfirm={(note) => status && change.mutate({ to: status, note })}
        loading={change.isPending}
        danger={status === 'REJECTED'}
        title={status ? `${STATUS_ACTION[status]} – ${r.code}?` : ''}
        reason={{ label: 'Ghi chú (lưu vào lịch sử)', placeholder: status === 'REJECTED' ? 'Lý do từ chối' : undefined }}
        confirmText={status ? STATUS_ACTION[status] : 'Xác nhận'}
      />
      {quoteOpen && <CreateQuoteDialog rfq={r} onClose={() => setQuoteOpen(false)} />}
      {convertOpen && <ConvertDialog rfq={r} quotes={convertible} onClose={() => setConvertOpen(false)} onDone={(o) => router.push(`/don-hang/${o.id}`)} />}
      {noteOpen && <NoteDialog rfq={r} onClose={() => setNoteOpen(false)} />}
      {link && <QuoteLinkDialog link={link} onClose={() => setLink(null)} />}
    </RequirePerm>
  );
}
