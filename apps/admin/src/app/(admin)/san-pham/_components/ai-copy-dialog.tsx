'use client';
import { PenLine } from 'lucide-react';
import { useState } from 'react';
import { Permission } from '@b2b/shared';
import { Alert, Button, Dialog, Field, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useMut } from '@/lib/hooks';
import { safeHtml } from '@/lib/html';
import type { ProductCopyResult } from '@/lib/types';

/** AI product copy: result is a draft until a person with marketing.approve applies it (BR-11). */
export function AiCopyDialog({ productId, open, onClose, onApply }: Readonly<{ productId: string; open: boolean; onClose: () => void; onApply: (d: ProductCopyResult['data']) => void }>) {
  const { can } = useAuth();
  const [instructions, setInstructions] = useState('');
  const [result, setResult] = useState<ProductCopyResult | null>(null);
  const gen = useMut(() => api<ProductCopyResult>(`/admin/marketing/ai/product-copy/${productId}`, { method: 'POST', body: { instructions: instructions.trim() || undefined } }), {
    onSuccess: setResult,
    invalidate: [['ai-generations']],
  });
  const canApply = can(Permission.MarketingApprove);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <PenLine className="h-4 w-4 text-brand-600" aria-hidden /> AI viết mô tả sản phẩm
        </span>
      }
      description="AI chỉ dùng dữ liệu sản phẩm và các công dụng đã xác nhận. Nội dung là bản nháp – hãy kiểm tra trước khi áp dụng."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button variant="secondary" loading={gen.isPending} onClick={() => gen.mutate()}>
            {result ? 'Tạo lại' : 'Tạo nội dung'}
          </Button>
          {result && (
            <Button
              disabled={!canApply}
              title={canApply ? undefined : 'Cần quyền duyệt nội dung marketing'}
              onClick={() => {
                onApply(result.data);
                onClose();
              }}
            >
              Áp dụng vào form
            </Button>
          )}
        </>
      }
    >
      <Field label="Yêu cầu thêm (không bắt buộc)">
        <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="VD: nhấn mạnh phù hợp cho salon tóc, giọng văn trẻ trung" />
      </Field>
      {result && (
        <div className="mt-4 space-y-3">
          {!!result.warnings.length && (
            <Alert tone="warning" title="Cần kiểm tra">
              Phát hiện cụm từ nhạy cảm/bị cấm: {result.warnings.join(', ')}
            </Alert>
          )}
          {!canApply && <Alert tone="info">Bạn có thể xem bản nháp; người có quyền duyệt marketing mới được áp dụng vào sản phẩm.</Alert>}
          <div className="rounded-lg border border-line p-3 text-sm">
            <p className="text-xs font-medium text-muted">Mô tả ngắn</p>
            <p className="mt-1">{result.data.shortDescription}</p>
          </div>
          <div className="rounded-lg border border-line p-3">
            <p className="text-xs font-medium text-muted">Mô tả chi tiết</p>
            <div className="prose-admin mt-1 text-sm" dangerouslySetInnerHTML={{ __html: safeHtml(result.data.descriptionHtml) }} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line p-3 text-sm">
              <p className="text-xs font-medium text-muted">SEO title</p>
              <p className="mt-1">{result.data.seoTitle}</p>
            </div>
            <div className="rounded-lg border border-line p-3 text-sm">
              <p className="text-xs font-medium text-muted">SEO description</p>
              <p className="mt-1">{result.data.seoDescription}</p>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}
