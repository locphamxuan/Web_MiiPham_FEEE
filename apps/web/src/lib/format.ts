const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
export const formatVnd = (n: number | null | undefined) => (n == null ? '—' : vnd.format(n));
export const formatDate = (d: string | Date | null | undefined, withTime = false) =>
  d ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', ...(withTime ? { timeStyle: 'short' } : {}), timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(d)) : '—';
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
