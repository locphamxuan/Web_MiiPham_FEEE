import { cn } from '@/lib/format';

const control =
  'rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-surface disabled:text-muted aria-[invalid=true]:border-red-400';

/** Controls fill their container unless the caller sets a width (class order alone cannot decide between w-full and w-36). */
const widthClass = (className?: string) => (/(?:^|\s)w-/.test(className ?? '') ? undefined : 'w-full');

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input className={cn(control, widthClass(className), 'h-9', className)} {...props} />;
}

export function Textarea({ className, rows = 3, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea rows={rows} className={cn(control, widthClass(className), 'py-2 leading-relaxed', className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<'select'>) {
  return (
    <select className={cn(control, widthClass(className), 'h-9 pr-8', className)} {...props}>
      {children}
    </select>
  );
}

export function Checkbox({ label, className, ...props }: React.ComponentProps<'input'> & { label?: React.ReactNode }) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 text-sm select-none', className)}>
      <input type="checkbox" className="h-4 w-4 rounded border-line accent-brand-600" {...props} />
      {label}
    </label>
  );
}

/** Accessible on/off switch. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: Readonly<{
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  disabled?: boolean;
}>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
        checked ? 'bg-brand-500' : 'bg-gray-300',
      )}
    >
      <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-4.5' : 'translate-x-0.5')} />
    </button>
  );
}

function FieldMessage({ error, hint }: Readonly<{ error?: string; hint?: React.ReactNode }>) {
  if (error) return <p className="text-xs text-red-600">{error}</p>;
  if (hint) return <p className="text-xs text-muted">{hint}</p>;
  return null;
}

export function Field({
  label,
  error,
  hint,
  required,
  className,
  children,
  htmlFor,
}: Readonly<{
  label?: React.ReactNode;
  error?: string;
  hint?: React.ReactNode;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
}>) {
  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-xs font-medium text-ink/80">
          {label}
          {required && <span className="ml-0.5 text-brand-600">*</span>}
        </label>
      )}
      {children}
      <FieldMessage error={error} hint={hint} />
    </div>
  );
}

/** Chip-style editor for string arrays (tags, hashtags, emails…). */
export function TagInput({
  value,
  onChange,
  placeholder = 'Nhập rồi nhấn Enter',
  prefix,
}: Readonly<{
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  prefix?: string;
}>) {
  const add = (raw: string) => {
    const items = raw
      .split(/[,\n]/)
      .map((s) => s.trim().replace(prefix ? new RegExp(`^\\${prefix}`) : /^$/, ''))
      .filter(Boolean);
    if (items.length) onChange([...value, ...items.filter((i) => !value.includes(i))]);
  };
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-line bg-white px-2 py-1.5 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 text-xs text-brand-800">
          {prefix}
          {t}
          <button type="button" aria-label={`Xoá ${t}`} className="text-brand-400 hover:text-brand-700" onClick={() => onChange(value.filter((x) => x !== t))}>
            ×
          </button>
        </span>
      ))}
      <input
        className="min-w-24 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70"
        placeholder={placeholder}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add(e.currentTarget.value);
            e.currentTarget.value = '';
          } else if (e.key === 'Backspace' && !e.currentTarget.value && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={(e) => {
          add(e.currentTarget.value);
          e.currentTarget.value = '';
        }}
      />
    </div>
  );
}
