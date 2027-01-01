import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import hosting from "./vercel.json" with { type: "json" };

const [everyPage] = hosting.routes;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  server: {
    // Same origin in the browser, so the API needs no CORS setup.
    proxy: {
      "/api": { target: process.env.API_PROXY_TARGET ?? "http://localhost:8000", ws: true },
    },
  },
  // The end-to-end tests run against this, so they fail if the security policy breaks something.
  preview: { headers: everyPage?.headers },
  test: {
    environment: "jsdom",
    include: ["src/**/__tests__/**"],
    setupFiles: "./src/test/setup.ts",
  },
});
