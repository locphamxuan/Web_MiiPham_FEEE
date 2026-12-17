type DateInput = string | Date | null | undefined;

const vnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('vi-VN');
export const formatVnd = (n: number | null | undefined) => (n == null ? '—' : vnd.format(n));
export const formatNumber = (n: number | null | undefined) => (n == null ? '—' : num.format(n));
export const formatDate = (d: DateInput, withTime = false) => {
  if (!d) return '—';
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: withTime ? 'short' : undefined, timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(d));
};
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** yyyy-mm-dd in local time (for <input type="date">). */
export const toDateInput = (d: DateInput) => {
  if (!d) return '';
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
/** yyyy-mm-ddThh:mm in local time (for <input type="datetime-local">). */
export const toDateTimeInput = (d: DateInput) => {
  if (!d) return '';
  const x = new Date(d);
  return `${toDateInput(x)}T${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
};
/** Start / end of a local day as ISO strings for API range filters. */
export const dayStartIso = (s: string) => (s ? new Date(`${s}T00:00:00`).toISOString() : undefined);
export const dayEndIso = (s: string) => (s ? new Date(`${s}T23:59:59.999`).toISOString() : undefined);

export const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000';
