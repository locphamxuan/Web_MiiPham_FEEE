import { getRequestConfig } from 'next-intl/server';

// Single locale for now; add locale routing (next-intl middleware) when more languages are needed.
export const defaultLocale = 'vi';

export default getRequestConfig(async () => ({
  locale: defaultLocale,
  messages: (await import(`../../messages/${defaultLocale}.json`)).default,
  timeZone: 'Asia/Ho_Chi_Minh',
}));
