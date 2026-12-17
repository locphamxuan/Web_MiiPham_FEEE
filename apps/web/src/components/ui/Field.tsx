import { useId } from 'react';
import { cn } from '@/lib/format';

export const inputClass =
  'block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 shadow-xs transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-brand-50/50 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-100';

interface FieldWrapProps {
  label?: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  required?: boolean;
  className?: string;
}

function Wrap({ id, label, error, hint, required, className, children }: FieldWrapProps & { id: string; children: React.ReactNode }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
          {required && <span className="ml-0.5 text-brand-600" aria-hidden> *</span>}
        </label>
      )}
      {children}
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

function FieldMessage({ id, error, hint }: Readonly<{ id: string; error?: string; hint?: React.ReactNode }>) {
  if (error) {
    return (
      <p id={`${id}-error`} className="text-xs text-red-600" role="alert">
        {error}
      </p>
    );
  }
  if (!hint) return null;
  return (
    <p id={`${id}-hint`} className="text-xs text-muted">
      {hint}
    </p>
  );
}

function describedBy(id: string, error?: string, hint?: React.ReactNode): string | undefined {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & FieldWrapProps;

export function Input({ label, error, hint, required, className, id, ...rest }: InputProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Wrap id={fid} label={label} error={error} hint={hint} required={required} className={className}>
      <input
        id={fid}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, error, hint)}
        className={inputClass}
        {...rest}
      />
    </Wrap>
  );
}

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrapProps;

export function Textarea({ label, error, hint, required, className, id, rows = 3, ...rest }: TextareaProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Wrap id={fid} label={label} error={error} hint={hint} required={required} className={className}>
      <textarea
        id={fid}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, error, hint)}
        className={inputClass}
        {...rest}
      />
    </Wrap>
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & FieldWrapProps;

export function Select({ label, error, hint, required, className, id, children, ...rest }: SelectProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Wrap id={fid} label={label} error={error} hint={hint} required={required} className={className}>
      <select id={fid} required={required} aria-invalid={error ? true : undefined} className={cn(inputClass, 'pr-8')} {...rest}>
        {children}
      </select>
    </Wrap>
  );
}
