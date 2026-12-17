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
  return typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v as string | number | boolean | bigint);
}

function serializeBody(body: unknown, isForm: boolean): BodyInit | undefined {
  if (body === undefined) return undefined;
  return isForm ? (body as FormData) : JSON.stringify(body);
}

export function buildQuery(query?: Record<string, unknown>) {
  if (!query) return '';
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) v.forEach((x: unknown) => qs.append(k, toParam(x)));
    else qs.set(k, toParam(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : '';
}

let refreshing: Promise<boolean> | null = null;
async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/v1/store/auth/refresh', { method: 'POST', credentials: 'include' })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

export async function api<T = unknown>(path: string, opts: Options = {}, retry = true): Promise<T> {
  const { body, query, headers, ...rest } = opts;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const res = await fetch(`/api/v1${path}${buildQuery(query)}`, {
    credentials: 'include',
    ...rest,
    headers: { ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: serializeBody(body, isForm),
  });
  if (res.status === 401 && retry && !path.startsWith('/store/auth/')) {
    if (await refreshSession()) return api<T>(path, opts, false);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.code ?? 'ERROR', data.message ?? 'Đã có lỗi xảy ra', data.errors ?? data.issues ?? data.details);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
