import { defineConfig } from "vite";

export default defineConfig({
  root: "src/midigen",
  publicDir: "../../scripts/midigen/assets",
  base: "./",
  build: { outDir: "../../dist/midigen", emptyOutDir: true },
});
