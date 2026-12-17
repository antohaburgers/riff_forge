import { defineConfig } from "vite";

export default defineConfig({
  root: "src/midigen",
  publicDir: "../../scripts/midigen/assets",
  base: "./",
  worker: { format: "es" },
  build: { outDir: "../../dist/midigen", emptyOutDir: true },
});
