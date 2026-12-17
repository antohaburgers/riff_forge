import { defineConfig } from "vite";

export default defineConfig({
  root: "src",
  publicDir: "../public",
  worker: { format: "es" },
  build: { outDir: "../dist", emptyOutDir: true },
  define: {
    __RIFF_VERSION__: JSON.stringify(process.env.npm_package_version || "2.1.0"),
    __RIFF_BUILD__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) || ""),
  },
});
