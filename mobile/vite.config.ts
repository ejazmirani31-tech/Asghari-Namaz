import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

// The mobile app reuses the web app's pages and components without a copy.
// Next.js imports are mapped to small offline equivalents.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(here, "../src"),
      "next/link": path.resolve(here, "src/shims/link.tsx"),
      "next/navigation": path.resolve(here, "src/shims/navigation.ts"),
      "next/headers": path.resolve(here, "src/shims/empty.ts"),
      "next/server": path.resolve(here, "src/shims/empty.ts"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2020",
    sourcemap: false,
  },
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
});
