import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

// The catalog API (server/index.mjs) runs on :8787. In dev, Vite proxies to it
// so the site and admin panel behave exactly like production behind nginx.
const API = process.env.API_ORIGIN || "http://127.0.0.1:8787";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "build",
    rollupOptions: {
      // links.html is links.blendjam.net: its own small bundle, without the site's router or ads.
      input: {
        main: path.resolve(__dirname, "index.html"),
        links: path.resolve(__dirname, "links.html"),
      },
    },
  },
  server: {
    allowedHosts: ["dev.sanketlamsal.com.np"],
    proxy: {
      "/api": API,
      "/uploads": API,
    },
  },
  preview: {
    proxy: {
      "/api": API,
      "/uploads": API,
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
