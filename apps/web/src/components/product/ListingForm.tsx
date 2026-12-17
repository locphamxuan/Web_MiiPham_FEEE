'use client';

import { useRouter } from 'next/navigation';
import { useRef, useTransition } from 'react';
import { cn } from '@/lib/format';

/**
 * GET form that navigates with the router (soft navigation, keeps scroll) and auto-submits when
 * selects/checkboxes/radios change. Works as a plain GET form without JS.
 */
export function ListingForm({ action, children, className, id }: Readonly<{ action: string; children: React.ReactNode; className?: string; id?: string }>) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  const submit = () => {
    const form = ref.current;
    if (!form) return;
    const fd = new FormData(form);
    const qs = new URLSearchParams();
    const brands: string[] = [];
    for (const [k, v] of fd.entries()) {
      const s = typeof v === 'string' ? v.trim() : '';
      if (!s || k === 'page') continue;
      if (k === 'brand') brands.push(s);
      else qs.set(k, s);
    }
    if (brands.length) qs.set('brand', brands.join(','));
    const s = qs.toString();
    start(() => router.push(s ? `${action}?${s}` : action, { scroll: false }));
  };

  return (
    <form
      id={id}
      ref={ref}
      action={action}
      method="get"
      className={cn(className, pending && 'opacity-70 transition-opacity')}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onChange={(e) => {
        const el = e.target as unknown as HTMLInputElement;
        if (el.name && (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT')) submit();
      }}
    >
      {children}
    </form>
  );
}
