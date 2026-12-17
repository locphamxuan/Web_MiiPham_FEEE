/** Public contact channels of Công ty XQ (shown in the header, footer and the floating contact dock). */
export const CONTACT = {
  zaloPhone: '0862317046',
  zaloUrl: 'https://zalo.me/0862317046',
  facebookUrl: 'https://www.facebook.com/loccphamxuan',
} as const;

/** "0862317046" → "0862 317 046" for display. */
export const formatPhone = (p: string) => p.replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');
