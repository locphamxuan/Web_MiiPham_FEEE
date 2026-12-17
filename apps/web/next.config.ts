import path from 'node:path';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  // Docker images use the standalone server (NEXT_OUTPUT=standalone); Vercel/Netlify use their own output.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  outputFileTracingRoot: path.join(import.meta.dirname, '../..'),
  // Workspace UI package ships TypeScript source.
  transpilePackages: ['@b2b/ui'],
  // Browser calls go to /api/v1 on this origin and are proxied to the API,
  // so auth cookies stay first-party on Vercel/Netlify domains.
  rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${apiUrl}/api/v1/:path*` }];
  },
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }, { protocol: 'http', hostname: 'localhost' }] },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
