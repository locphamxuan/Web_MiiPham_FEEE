import 'server-only';
import { buildQuery } from './api';

// Server Components fetch the API directly (absolute URL) with ISR caching for public data.
const API_URL = process.env.API_URL ?? 'http://localhost:4000';

export async function serverApi<T>(path: string, opts: { query?: Record<string, unknown>; revalidate?: number | false; tags?: string[] } = {}): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1${path}${buildQuery(opts.query)}`, {
      next: { revalidate: opts.revalidate ?? 60, tags: opts.tags },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`API ${res.status} ${path}`);
    return (await res.json()) as T;
  } catch (err) {
    console.error('[serverApi]', err);
    return null;
  }
}
