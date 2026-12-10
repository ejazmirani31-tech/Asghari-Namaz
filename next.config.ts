import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Ship the SQLite data file with the server code, so the app can copy it to
  // a writable folder at runtime.
  outputFileTracingIncludes: {
    "/api/**": ["./prisma/seed.db"],
    "/**": ["./prisma/seed.db"],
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
