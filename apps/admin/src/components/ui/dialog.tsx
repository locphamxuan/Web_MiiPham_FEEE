'use client';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/format';
import { Button } from './button';
import { Field, Textarea } from './input';

const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: Readonly<{
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: keyof typeof sizes;
}>) {
  const titleId = useId();
  const panel = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[contenteditable="true"],[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0]!;
        const last = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      const target = panel.current?.querySelector<HTMLElement>('[data-autofocus],input:not([type=hidden]):not([disabled]),textarea,select') ?? panel.current;
      target?.focus();
    }, 20);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open || !mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto animate-fade bg-ink/40 p-4 backdrop-blur-[1px] sm:p-8">
      <button type="button" tabIndex={-1} aria-label="Đóng" className="fixed inset-0 cursor-default" onClick={onClose} />
      <dialog
        ref={panel}
        open
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn('relative m-0 my-auto w-full animate-rise rounded-card border-0 bg-white p-0 text-inherit shadow-xl outline-none', sizes[size])}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-md p-1 text-muted hover:bg-brand-50 hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[calc(100vh-12rem)] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface/60 px-5 py-3 rounded-b-card">{footer}</div>}
      </dialog>
    </div>,
    document.body,
  );
}

/** Confirmation with optional required reason/note input. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Xác nhận',
  danger,
  loading,
  reason,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  title: React.ReactNode;
  message?: React.ReactNode;
  confirmText?: string;
  danger?: boolean;
  loading?: boolean;
  reason?: { label: string; required?: boolean; placeholder?: string };
}>) {
  const [text, setText] = useState('');
  useEffect(() => {
    if (open) setText('');
  }, [open]);
  const invalid = !!reason?.required && text.trim().length < 3;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={loading} disabled={invalid} onClick={() => onConfirm(text.trim())} data-autofocus>
            {confirmText}
          </Button>
        </>
      }
    >
      {message && <div className="text-sm text-ink/80">{message}</div>}
      {reason && (
        <Field label={reason.label} required={reason.required} className="mt-3" hint={reason.required ? 'Tối thiểu 3 ký tự' : undefined}>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={reason.placeholder} />
        </Field>
      )}
    </Dialog>
  );
}
