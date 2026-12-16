import { defineConfig } from "vite";
export default defineConfig({
  build: { target: ["chrome107", "edge107", "firefox104", "safari16"] },
});
