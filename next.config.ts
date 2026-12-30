import type { NextConfig } from "next";

// Baseline hardening for every response. (A full CSP needs Clerk's script hosts; add it with monitoring.)
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// Members' photos are served from Supabase Storage.
const photoServer = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
// Only the browser tests' stand-in storage runs on this computer. The live site keeps https and no local addresses.
const localPhotos = photoServer?.hostname === "localhost";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: photoServer
      ? [{ protocol: localPhotos ? "http" : "https", hostname: photoServer.hostname, pathname: "/storage/v1/object/public/piece-photos/**" }]
      : [],
    dangerouslyAllowLocalIP: localPhotos,
  },
  // Photos are shrunk in the browser first, but can still pass the 1 MB default.
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // A stray lockfile in the user folder otherwise confuses root detection.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
