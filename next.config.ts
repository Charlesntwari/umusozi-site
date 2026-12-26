import type { NextConfig } from 'next';

const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite'],
  poweredByHeader: false,
  // Room for one photo. The browser shrinks photos first, and lib/store.ts refuses anything over 3 MB.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  async redirects() {
    const french = [{ type: 'header' as const, key: 'accept-language', value: 'fr.*' }];
    return [{ source: '/', has: french, destination: '/fr', permanent: false }, { source: '/', destination: '/en', permanent: false }];
  },
  // The migrations are read while running, so include them in the built server.
  outputFileTracingIncludes: { '/*': ['./supabase/migrations/*'] },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      // Booking pages have a private key in their address, so never pass it to other sites.
      { key: 'Referrer-Policy', value: 'same-origin' },
    ] }];
  },
};
export default config;
