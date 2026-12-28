'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ORDER_STATUS_LABEL, ORDER_TRANSITIONS, type OrderStatus, PAYMENT_METHOD_LABEL, Permission, PURCHASE_TYPE_LABEL } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { StatusTimeline } from '@/components/status-timeline';
import {
  Alert, Button, Card, CardBody, CardHeader, ConfirmDialog, DataTable, DescriptionList, Dialog, Field, Input, LoadingBlock, PageHeader, Select, StatusBadge, Textarea,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { nullify } from '@/lib/catalog';
import { formatDate, formatNumber, formatVnd, toDateTimeInput } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import { useActorName } from '@/lib/staff';
import type { Order, Payment } from '@/lib/types';

type FulfilStatus = Exclude<OrderStatus, 'PENDING_CONFIRMATION' | 'CONFIRMED'>;
const ACTION_LABEL: Record<FulfilStatus, string> = { PREPARING: 'Bắt đầu chuẩn bị', SHIPPED: 'Giao cho vận chuyển', COMPLETED: 'Hoàn thành', CANCELLED: 'Huỷ đơn' };
const ACTION_HINT: Partial<Record<FulfilStatus, string>> = {
  CANCELLED: 'Hàng đang giữ sẽ được trả lại kho. Khách sẽ nhận email thông báo.',
  SHIPPED: 'Tồn kho sẽ được trừ khi giao cho đơn vị vận chuyển.',
};

const money = (msg: string) => z.number({ error: msg }).int('Số nguyên').nonnegative('Không âm');

const confirmSchema = z.object({ shippingFee: money('Nhập phí vận chuyển'), discount: money('Nhập giảm giá'), note: z.string().trim().max(500) });
type ConfirmValues = z.infer<typeof confirmSchema>;

function ConfirmOrderDialog({ order, onClose }: Readonly<{ order: Order; onClose: () => void }>) {
  const { register, handleSubmit, watch, formState } = useForm<ConfirmValues>({ resolver: zodResolver(confirmSchema), defaultValues: { shippingFee: order.shippingFee || Number.NaN, discount: order.discount, note: '' } });
  const m = useMut((v: ConfirmValues) => api(`/admin/orders/${order.id}/confirm`, { method: 'POST', body: { ...v, note: v.note || undefined } }), {
    success: 'Đã xác nhận đơn hàng',
    invalidate: [['order', order.id], ['orders'], ['dashboard']],
    onSuccess: onClose,
  });
  const [fee, discount] = watch(['shippingFee', 'discount']);
  const total = order.subtotal + (Number.isFinite(fee) ? fee : 0) - (Number.isFinite(discount) ? discount : 0);
  const e = formState.errors;
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={`Xác nhận đơn ${order.code}`}
      description="Nhập phí vận chuyển thực tế. Khách sẽ nhận email xác nhận với tổng tiền cuối cùng."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button loading={m.isPending} onClick={submit}>
            Xác nhận đơn
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Phí vận chuyển (VND)" required error={e.shippingFee?.message}>
          <Input type="number" min={0} {...register('shippingFee', { valueAsNumber: true })} />
        </Field>
        <Field label="Giảm giá (VND)" error={e.discount?.message}>
          <Input type="number" min={0} {...register('discount', { valueAsNumber: true })} />
        </Field>
        <Field label="Ghi chú (lưu vào lịch sử)">
          <Input {...register('note')} />
        </Field>
        <div className="space-y-1 rounded-lg bg-surface p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Tạm tính</span>
            <span className="tabular-nums">{formatVnd(order.subtotal)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Tổng sau xác nhận</span>
            <span className={total < 0 ? 'text-red-600 tabular-nums' : 'tabular-nums'}>{formatVnd(total)}</span>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

function StatusDialog({ order, to, onClose }: Readonly<{ order: Order; to: FulfilStatus; onClose: () => void }>) {
  const [note, setNote] = useState('');
  const [carrier, setCarrier] = useState(order.carrier ?? '');
  const [tracking, setTracking] = useState(order.trackingCode ?? '');
  const [reason, setReason] = useState('');
  const m = useMut(
    () =>
      api(`/admin/orders/${order.id}/status`, {
        method: 'POST',
        body: {
          status: to,
          note: note.trim() || undefined,
          ...(to === 'SHIPPED' ? { carrier: carrier.trim() || undefined, trackingCode: tracking.trim() || undefined } : {}),
          ...(to === 'CANCELLED' ? { cancelReason: reason.trim() } : {}),
        },
      }),
    { success: `Đã chuyển đơn sang "${ORDER_STATUS_LABEL[to]}"`, invalidate: [['order', order.id], ['orders'], ['dashboard'], ['inventory']], onSuccess: onClose },
  );
  const invalid = to === 'CANCELLED' && reason.trim().length < 3;
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={`${ACTION_LABEL[to]} – ${order.code}`}
      description={ACTION_HINT[to]}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button variant={to === 'CANCELLED' ? 'danger' : 'primary'} disabled={invalid} loading={m.isPending} onClick={() => m.mutate()}>
            {ACTION_LABEL[to]}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {to === 'SHIPPED' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Đơn vị vận chuyển">
              <Input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="VD: GHN, Viettel Post" />
            </Field>
            <Field label="Mã vận đơn">
              <Input value={tracking} onChange={(e) => setTracking(e.target.value)} />
            </Field>
          </div>
        )}
        {to === 'CANCELLED' && (
          <Field label="Lý do huỷ" required hint="Tối thiểu 3 ký tự">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        )}
        <Field label="Ghi chú nội bộ (lưu vào lịch sử)">
          <Input value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

const paymentSchema = z.object({
  amount: z.number({ error: 'Nhập số tiền' }).int().positive('Số tiền phải > 0'),
  method: z.enum(['BANK_TRANSFER', 'COD']),
  reference: z.string().trim().max(100),
  note: z.string().trim().max(500),
  paidAt: z.string().min(1, 'Chọn thời điểm'),
});
type PaymentValues = z.infer<typeof paymentSchema>;

function PaymentDialog({ order, onClose }: Readonly<{ order: Order; onClose: () => void }>) {
  const remaining = Math.max(0, order.total - order.paidAmount);
  const { register, handleSubmit, formState } = useForm<PaymentValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { amount: remaining || Number.NaN, method: order.paymentMethod, reference: '', note: '', paidAt: toDateTimeInput(new Date()) },
  });
  const m = useMut(
    (v: PaymentValues) =>
      api(`/admin/orders/${order.id}/payments`, {
        method: 'POST',
        body: { amount: v.amount, method: v.method, reference: v.reference || undefined, note: v.note || undefined, paidAt: new Date(v.paidAt).toISOString() },
      }),
    { success: 'Đã ghi nhận thanh toán', invalidate: [['order', order.id], ['orders']], onSuccess: onClose },
  );
  const e = formState.errors;
  const submit = handleSubmit((v) => m.mutate(v));
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Ghi nhận thanh toán"
      description={`Còn phải thu ${formatVnd(remaining)}. Trạng thái thanh toán được tính tự động theo tổng đã thu.`}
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
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field label="Số tiền (VND)" required error={e.amount?.message}>
          <Input type="number" min={1} {...register('amount', { valueAsNumber: true })} />
        </Field>
        <Field label="Hình thức">
          <Select {...register('method')}>
            {Object.entries(PAYMENT_METHOD_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Mã giao dịch / tham chiếu">
          <Input {...register('reference')} />
        </Field>
        <Field label="Thời điểm nhận" required error={e.paidAt?.message}>
          <Input type="datetime-local" {...register('paidAt')} />
        </Field>
        <Field label="Ghi chú" className="sm:col-span-2">
          <Input {...register('note')} />
        </Field>
      </form>
    </Dialog>
  );
}

function InfoDialog({ order, onClose }: Readonly<{ order: Order; onClose: () => void }>) {
  const [form, setForm] = useState({ carrier: order.carrier ?? '', trackingCode: order.trackingCode ?? '', internalNote: order.internalNote ?? '' });
  const m = useMut(
    () => api(`/admin/orders/${order.id}`, { method: 'PATCH', body: { carrier: nullify(form.carrier), trackingCode: nullify(form.trackingCode), internalNote: nullify(form.internalNote) } }),
    { success: 'Đã cập nhật', invalidate: [['order', order.id]], onSuccess: onClose },
  );
  return (
    <Dialog
      open
      onClose={onClose}
      title="Vận chuyển & ghi chú nội bộ"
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Đơn vị vận chuyển">
          <Input value={form.carrier} onChange={(e) => setForm({ ...form, carrier: e.target.value })} />
        </Field>
        <Field label="Mã vận đơn">
          <Input value={form.trackingCode} onChange={(e) => setForm({ ...form, trackingCode: e.target.value })} />
        </Field>
        <Field label="Ghi chú nội bộ" className="sm:col-span-2" hint="Chỉ nhân viên thấy">
          <Textarea rows={4} value={form.internalNote} onChange={(e) => setForm({ ...form, internalNote: e.target.value })} />
        </Field>
      </div>
    </Dialog>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { can } = useAuth();
  const actorName = useActorName();
  const { data: o, isLoading, error } = useQuery({ queryKey: ['order', id], queryFn: () => api<Order>(`/admin/orders/${id}`) });
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => api<Record<string, unknown>>('/admin/settings') });
  const company = settings.data?.company as { name?: string; phone?: string; address?: string; taxCode?: string } | undefined;
  const [confirm, setConfirm] = useState(false);
  const [transition, setTransition] = useState<FulfilStatus | null>(null);
  const [payment, setPayment] = useState(false);
  const [info, setInfo] = useState(false);
  const [delPay, setDelPay] = useState<Payment | null>(null);
  const removePay = useMut((pid: string) => api(`/admin/orders/${id}/payments/${pid}`, { method: 'DELETE' }), {
    success: 'Đã xoá khoản thanh toán',
    invalidate: [['order', id], ['orders']],
    onSuccess: () => setDelPay(null),
  });

  if (isLoading) return <LoadingBlock />;
  if (error || !o) return <Alert tone="error">{errorMessage(error)}</Alert>;

  const transitions = ORDER_TRANSITIONS[o.status].filter((s): s is FulfilStatus => s !== 'CONFIRMED');
  const remaining = o.total - o.paidAmount;
  const address = [o.address, o.ward, o.district, o.province].filter(Boolean).join(', ');
  const rfqNote = o.rfq ? ` · từ yêu cầu ${o.rfq.code}` : '';
  const quoteNote = o.quote ? ` / báo giá ${o.quote.code}` : '';

  return (
    <RequirePerm perm={Permission.OrderRead}>
      {/* Print-only letterhead */}
      <div className="mb-4 hidden border-b border-gray-300 pb-3 print:block">
        <p className="text-lg font-bold">{company?.name ?? 'Phiếu đơn hàng'}</p>
        <p className="text-xs">{[company?.address, company?.phone, company?.taxCode && `MST: ${company.taxCode}`].filter(Boolean).join(' · ')}</p>
      </div>
      <PageHeader
        back="/don-hang"
        title={`Đơn ${o.code}`}
        badge={
          <>
            <StatusBadge kind="order" status={o.status} />
            <StatusBadge kind="payment" status={o.paymentStatus} />
          </>
        }
        description={`Đặt lúc ${formatDate(o.createdAt, true)}${rfqNote}${quoteNote}`}
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> In
            </Button>
            {o.status === 'PENDING_CONFIRMATION' && can(Permission.OrderWrite) && (
              <Button onClick={() => setConfirm(true)}>
                <CheckCircle2 className="h-4 w-4" /> Xác nhận đơn
              </Button>
            )}
            {can(Permission.OrderFulfill) &&
              transitions.map((s) => (
                <Button key={s} variant={s === 'CANCELLED' ? 'outline' : 'secondary'} className={s === 'CANCELLED' ? 'text-red-600' : undefined} onClick={() => setTransition(s)}>
                  {ACTION_LABEL[s]}
                </Button>
              ))}
          </>
        }
      />
      {o.status === 'CANCELLED' && o.cancelReason && (
        <Alert tone="error" title="Đơn đã huỷ" className="mb-4">
          {o.cancelReason}
        </Alert>
      )}
      {o.status === 'PENDING_CONFIRMATION' && (
        <Alert tone="warning" className="mb-4 print:hidden">
          Đơn chưa xác nhận – tổng tiền chưa gồm phí vận chuyển. Kiểm tra tồn kho rồi bấm “Xác nhận đơn” để nhập phí vận chuyển.
        </Alert>
      )}
      <div className="grid gap-5 xl:grid-cols-3 print:block">
        <div className="space-y-5 xl:col-span-2">
          <Card className="print:border-0 print:shadow-none">
            <CardHeader title="Sản phẩm" description="Giá đã chốt tại thời điểm đặt hàng" />
            <DataTable
              rows={o.items}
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
                { key: 'q', header: 'SL', render: (i) => formatNumber(i.qty), className: 'text-right tabular-nums', headerClassName: 'text-right' },
                { key: 'u', header: 'Đơn giá', render: (i) => formatVnd(i.unitPrice), className: 'text-right tabular-nums', headerClassName: 'text-right' },
                { key: 't', header: 'Thành tiền', render: (i) => <span className="font-medium">{formatVnd(i.lineTotal)}</span>, className: 'text-right tabular-nums', headerClassName: 'text-right' },
              ]}
            />
            <div className="ml-auto max-w-xs space-y-1.5 border-t border-line px-5 py-4 text-sm">
              {[
                ['Tạm tính', formatVnd(o.subtotal)],
                ['Phí vận chuyển', o.status === 'PENDING_CONFIRMATION' ? 'Chờ xác nhận' : formatVnd(o.shippingFee)],
                ...(o.discount ? [['Giảm giá', `−${formatVnd(o.discount)}`]] : []),
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-muted">{k}</span>
                  <span className="tabular-nums">{v}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-line pt-1.5 text-base font-semibold">
                <span>Tổng cộng</span>
                <span className="tabular-nums">{formatVnd(o.total)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted">Đã thu</span>
                <span className="tabular-nums">{formatVnd(o.paidAmount)}</span>
              </div>
              {remaining > 0 && o.status !== 'CANCELLED' && (
                <div className="flex justify-between text-xs font-medium text-red-600">
                  <span>Còn phải thu</span>
                  <span className="tabular-nums">{formatVnd(remaining)}</span>
                </div>
              )}
            </div>
          </Card>

          <Card className="print:hidden">
            <CardHeader
              title="Thanh toán"
              description={`${PURCHASE_TYPE_LABEL[o.purchaseType]} · ${PAYMENT_METHOD_LABEL[o.paymentMethod]}`}
              actions={
                can(Permission.PaymentWrite) &&
                o.status !== 'CANCELLED' && (
                  <Button size="sm" variant="secondary" onClick={() => setPayment(true)}>
                    <Plus className="h-3.5 w-3.5" /> Ghi nhận thanh toán
                  </Button>
                )
              }
            />
            {o.transferReportedAt && remaining > 0 && (
              <Alert tone="warning" className="mx-5 mt-4">
                Khách báo đã chuyển khoản lúc {formatDate(o.transferReportedAt, true)}. Đối chiếu sao kê rồi bấm “Ghi nhận thanh toán”.
              </Alert>
            )}
            <DataTable
              rows={o.payments}
              rowKey={(p) => p.id}
              empty={<p className="px-5 py-6 text-sm text-muted">Chưa có khoản thanh toán nào.</p>}
              columns={[
                { key: 'd', header: 'Thời điểm', render: (p) => <span className="text-xs">{formatDate(p.paidAt, true)}</span> },
                { key: 'm', header: 'Hình thức', render: (p) => PAYMENT_METHOD_LABEL[p.method] },
                { key: 'r', header: 'Tham chiếu', render: (p) => <span className="text-xs">{[p.reference, p.note].filter(Boolean).join(' · ') || '—'}</span> },
                { key: 'a', header: 'Số tiền', render: (p) => <span className="font-medium">{formatVnd(p.amount)}</span>, className: 'text-right tabular-nums', headerClassName: 'text-right' },
                {
                  key: 'x',
                  header: '',
                  className: 'text-right',
                  render: (p) =>
                    can(Permission.PaymentWrite) && (
                      <Button size="icon" variant="ghost" aria-label="Xoá khoản thanh toán" onClick={() => setDelPay(p)}>
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    ),
                },
              ]}
            />
          </Card>
        </div>

        <div className="space-y-5 print:mt-4">
          <Card className="print:border-0 print:shadow-none">
            <CardHeader
              title="Khách hàng & giao hàng"
              actions={
                o.customer && (
                  <Link href={`/khach-hang/${o.customer.id}`} className="text-xs font-medium text-brand-600 hover:underline print:hidden">
                    Hồ sơ khách
                  </Link>
                )
              }
            />
            <CardBody>
              <DescriptionList
                items={[
                  ['Người nhận', o.fullName],
                  ['Điện thoại', o.phone],
                  ['Email', o.email],
                  ['Doanh nghiệp', o.companyName],
                  ['Mã số thuế', o.taxCode],
                  ['Địa chỉ', address],
                  ['Ghi chú của khách', o.note && <span className="whitespace-pre-line">{o.note}</span>],
                ]}
              />
            </CardBody>
          </Card>
          <Card className="print:hidden">
            <CardHeader
              title="Vận chuyển & nội bộ"
              actions={
                can(Permission.OrderWrite) && (
                  <Button size="sm" variant="ghost" onClick={() => setInfo(true)}>
                    <Pencil className="h-3.5 w-3.5" /> Sửa
                  </Button>
                )
              }
            />
            <CardBody>
              <DescriptionList
                items={[
                  ['Vận chuyển', o.carrier],
                  ['Mã vận đơn', o.trackingCode],
                  ['Xác nhận', o.confirmedAt && formatDate(o.confirmedAt, true)],
                  ['Giao đi', o.shippedAt && formatDate(o.shippedAt, true)],
                  ['Hoàn thành', o.completedAt && formatDate(o.completedAt, true)],
                  ['Ghi chú nội bộ', o.internalNote && <span className="whitespace-pre-line">{o.internalNote}</span>],
                ]}
              />
            </CardBody>
          </Card>
          <Card className="print:hidden">
            <CardHeader title="Lịch sử trạng thái" />
            <CardBody>
              <StatusTimeline history={o.history} kind="order" actorName={actorName} />
            </CardBody>
          </Card>
        </div>
      </div>
      {confirm && <ConfirmOrderDialog order={o} onClose={() => setConfirm(false)} />}
      {transition && <StatusDialog order={o} to={transition} onClose={() => setTransition(null)} />}
      {payment && <PaymentDialog order={o} onClose={() => setPayment(false)} />}
      {info && <InfoDialog order={o} onClose={() => setInfo(false)} />}
      <ConfirmDialog
        open={!!delPay}
        onClose={() => setDelPay(null)}
        onConfirm={() => delPay && removePay.mutate(delPay.id)}
        loading={removePay.isPending}
        danger
        title="Xoá khoản thanh toán?"
        message={delPay && `Khoản ${formatVnd(delPay.amount)} sẽ bị xoá, trạng thái thanh toán được tính lại.`}
        confirmText="Xoá"
      />
    </RequirePerm>
  );
}
