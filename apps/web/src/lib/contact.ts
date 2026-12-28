/** Default public contact channels of XQ Beauty & Health; links saved in Admin → Cài đặt take precedence. */
export const CONTACT = {
  zaloUrl: 'https://zalo.me/0862317046',
  facebookUrl: 'https://www.facebook.com/loccphamxuan',
} as const;

/** "0862317046" → "0862 317 046" for display. */
const formatPhone = (p: string) => p.replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');

export interface ZaloContact {
  url: string;
  /** "Zalo 0862 317 046", or just "Zalo" when the link has no phone number (Official Account). */
  label: string;
}

/** Accepts what staff may type in settings: a phone number or a link. */
export function zaloContact(saved?: string | null): ZaloContact {
  const value = saved?.trim() ?? '';
  const digits = value.replace(/[\s.]/g, '');
  let url: string = CONTACT.zaloUrl;
  if (/^\d{9,12}$/.test(digits)) url = `https://zalo.me/${digits}`;
  else if (value.startsWith('https://')) url = value;
  const phone = /zalo\.me\/(\d{9,12})$/.exec(url)?.[1];
  return { url, label: phone ? `Zalo ${formatPhone(phone)}` : 'Zalo' };
}

/** Settings keep one text field: "0903 066 233 - 0989 024 736" → one tel: link per number. */
export const splitPhones = (phone?: string | null) =>
  (phone ?? '')
    .split(/ [-–] |[,;/]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((label) => ({ label, href: `tel:${label.replace(/[^\d+]/g, '')}` }));
