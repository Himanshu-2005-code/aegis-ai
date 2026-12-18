// BACKEND_URL (server-side only): when set, the browser talks to the API
// through this site's own /api/v1 path and Next.js forwards it to the
// backend. The session cookie then belongs to the frontend's own domain,
// so login works even though the backend runs on a different host (e.g.
// Vercel + Render). Pair it with NEXT_PUBLIC_API_URL=/ so the client calls
// the relative path. Left unset, nothing is proxied (local dev).
const backendUrl = (process.env.BACKEND_URL ?? '').replace(/\/$/, '');

const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (!backendUrl) return [];
    return [{ source: '/api/v1/:path*', destination: `${backendUrl}/api/v1/:path*` }];
  },
};

export default nextConfig;
