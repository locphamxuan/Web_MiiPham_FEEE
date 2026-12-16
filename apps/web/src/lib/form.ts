import type { z } from 'zod';
import { ApiError } from './api';

export type FieldErrors = Record<string, string>;

/** Maps zod issues to `{ "contact.phone": "message" }` (first message per path). */
export function zodFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.');
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/** Extracts field errors from an API validation error (`issues: [{ path, message }]`). */
export function apiFieldErrors(err: unknown): FieldErrors {
  if (!(err instanceof ApiError) || !Array.isArray(err.details)) return {};
  const out: FieldErrors = {};
  for (const d of err.details as { path?: unknown; message?: unknown }[]) {
    if (typeof d?.path === 'string' && typeof d.message === 'string' && !(d.path in out)) out[d.path] = d.message;
  }
  return out;
}

export const errorMessage = (err: unknown, fallback = 'Đã có lỗi xảy ra') => (err instanceof ApiError || err instanceof Error ? err.message || fallback : fallback);

/** Trims strings and turns empty optional strings into undefined. */
export function clean<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const s = typeof v === 'string' ? v.trim() : v;
    out[k] = s === '' ? undefined : s;
  }
  return out as T;
}
