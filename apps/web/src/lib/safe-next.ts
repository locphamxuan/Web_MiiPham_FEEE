/** Only allow same-site relative redirects after login (prevents open redirects). */
export function safeNext(next: unknown, fallback = '/tai-khoan') {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}
