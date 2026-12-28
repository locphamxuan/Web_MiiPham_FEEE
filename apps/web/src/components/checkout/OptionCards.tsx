import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/format';

export interface Option<T extends string> {
  value: T;
  label: string;
  desc: string;
  icon?: LucideIcon;
}

/** Radio group drawn as cards. The legend is read by screen readers; the visible title sits above the group. */
export function OptionCards<T extends string>({ name, legend, options, value, onChange }: Readonly<{ name: string; legend: string; options: Option<T>[]; value: T; onChange: (v: T) => void }>) {
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      <legend className="sr-only">{legend}</legend>
      {options.map(({ value: v, label, desc, icon: Icon }) => (
        <label
          key={v}
          className={cn(
            'flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-400',
            value === v ? 'border-brand-500 bg-brand-50' : 'border-line bg-white hover:border-brand-300',
          )}
        >
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="mt-1 accent-brand-600" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              {Icon && <Icon className="size-4 shrink-0 text-brand-600" aria-hidden />}
              {label}
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-muted">{desc}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
