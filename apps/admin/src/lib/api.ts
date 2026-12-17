// Browser-side API client: same-origin /api/v1 (proxied by next.config rewrites), cookie auth.
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

type Options = Omit<RequestInit, 'body'> & { body?: unknown; query?: Record<string, unknown> };

function toParam(v: unknown): string {
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') return String(v);
  if (v instanceof Date) return v.toISOString();
  return JSON.stringify(v);
}

export function buildQuery(query?: Record<string, unknown>) {
  if (!query) return '';
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) v.forEach((x) => qs.append(k, toParam(x)));
    else qs.set(k, toParam(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

/** Fired when the session can no longer be refreshed – the auth gate redirects to the login page. */
export const AUTH_EXPIRED_EVENT = 'admin:auth-expired';

let refreshing: Promise<boolean> | null = null;
async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/v1/admin/auth/refresh', { method: 'POST', credentials: 'include' })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

const NO_REFRESH = /^\/admin\/auth\/(login|refresh|logout)/;

function encodeBody(body: unknown, isForm: boolean): BodyInit | undefined {
  if (body === undefined) return undefined;
  return isForm ? (body as FormData) : JSON.stringify(body);
}

async function request(path: string, opts: Options, retry: boolean): Promise<Response> {
  const { body, query, headers, ...rest } = opts;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const res = await fetch(`/api/v1${path}${buildQuery(query)}`, {
    credentials: 'include',
    ...rest,
    headers: { ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: encodeBody(body, isForm),
  });
  if (res.status === 401 && !NO_REFRESH.test(path)) {
    if (retry && (await refreshSession())) return request(path, opts, false);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.code ?? 'ERROR', data.message ?? 'Đã có lỗi xảy ra', data.issues ?? data.errors ?? data.missing ?? data.details);
  }
  return res;
}

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const res = await request(path, opts, true);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Downloads a file response (e.g. XLSX export) and saves it with the server-provided filename. */
export async function download(path: string, query?: Record<string, unknown>, fallbackName = 'export') {
  const res = await request(path, { query }, true);
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') ?? '';
  const name = /filename="?([^";]+)"?/.exec(cd)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Human readable message, including the first validation issue when present. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const d = e.details;
    if (Array.isArray(d) && d.length && typeof d[0] === 'object' && d[0] && 'message' in d[0]) {
      const first = d[0] as { path?: string; message: string };
      const where = first.path ? `${first.path} – ` : '';
      return `${e.message}: ${where}${first.message}`;
    }
    return e.message;
  }
  return e instanceof Error ? e.message : 'Đã có lỗi xảy ra';
}
