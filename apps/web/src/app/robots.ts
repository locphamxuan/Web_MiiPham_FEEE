import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/gio-hang', '/thanh-toan', '/tai-khoan', '/don-hang/', '/yeu-cau-bao-gia/', '/bao-gia/', '/dat-lai-mat-khau', '/xac-thuc-email'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
