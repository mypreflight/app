import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const app = path.resolve(import.meta.dirname, "..");

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  cacheDir: path.resolve(app, "../vite-cache-new"),
  publicDir: path.resolve(app, "public-taxi"),
  plugins: [tailwindcss()],
  resolve: { alias: { "~": path.resolve(app, "app") } },
  define: { "import.meta.env.PACKAGE_VERSION": JSON.stringify("test"), "import.meta.env.VITE_FLIGHT_TRACKER_API_HOST": JSON.stringify("https://api.invalid") },
  build: { outDir: path.resolve(app, "../dist-new"), emptyOutDir: true, chunkSizeWarningLimit: 4000, rollupOptions: { output: { assetFileNames: (asset) => asset.names.some((name) => name.endsWith(".mjs")) ? "assets/[name]-[hash].js" : "assets/[name]-[hash][extname]" } } },
});
