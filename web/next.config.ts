import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite (the local in-process Postgres) loads its WebAssembly files from its own folder,
  // so it must stay a normal Node.js package instead of being bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // The push service worker (public/sw.js, M6b): always fetched fresh, so a fix reaches every
  // browser at its next check, and allowed to load nothing from anywhere else (Next's PWA guide).
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
