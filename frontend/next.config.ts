import type { NextConfig } from "next";

// The browser always calls same-origin /api/*.
// - On Vercel (vercel.json "services"), the top-level rewrite sends /api/* straight
//   to the FastAPI service before Next.js sees it, so no proxy is needed here.
// - Locally with `npm run dev`, Next.js proxies /api/* to the FastAPI dev server.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";
const ON_VERCEL = Boolean(process.env.VERCEL);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    if (ON_VERCEL) return [];
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;
