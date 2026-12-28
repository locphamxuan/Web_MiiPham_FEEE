'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useTransition } from 'react';
import { cn } from '@/lib/format';
import { FACET_KEYS } from '@/lib/site';

/** Fields where several boxes can be ticked, with the separator the API expects between their values. */
const SEPARATORS = new Map<string, string>([['brand', ','], ...FACET_KEYS.map((k) => [k, '|'] as [string, string])]);

/** Form fields → query string, without empty values and page number. */
function toQuery(form: HTMLFormElement, dropFacets: boolean): string {
  const values = new Map<string, string[]>();
  for (const [key, raw] of new FormData(form).entries()) {
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (!value || key === 'page' || (dropFacets && FACET_KEYS.includes(key as never))) continue;
    values.set(key, [...(values.get(key) ?? []), value]);
  }
  const qs = new URLSearchParams();
  for (const [key, list] of values) qs.set(key, list.join(SEPARATORS.get(key) ?? ','));
  return qs.toString();
}

/** Puts uncontrolled fields back to what the server rendered for the current URL ("clear filters", browser back). */
function syncFields(form: HTMLFormElement) {
  for (const el of form.elements) {
    if (el instanceof HTMLSelectElement) el.value = el.dataset.value ?? el.value;
    else if (el instanceof HTMLInputElement && el.name) {
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
      else el.value = el.defaultValue;
    }
  }
}

/**
 * GET form that navigates with the router (soft navigation, keeps scroll) and auto-submits when
 * selects/checkboxes/radios change. Works as a plain GET form without JS.
 */
export function ListingForm({ action, children, className }: Readonly<{ action: string; children: React.ReactNode; className?: string }>) {
  const router = useRouter();
  const params = useSearchParams().toString();
  const ref = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (ref.current) syncFields(ref.current);
  }, [params]);

  const submit = (dropFacets = false) => {
    if (!ref.current) return;
    const s = toQuery(ref.current, dropFacets);
    start(() => router.push(s ? `${action}?${s}` : action, { scroll: false }));
  };

  return (
    <form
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
        // Each category has its own attributes (skin type, ginseng age…): start over when it changes.
        if (el.name && (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT')) submit(el.name === 'category');
      }}
    >
      {children}
    </form>
  );
}
