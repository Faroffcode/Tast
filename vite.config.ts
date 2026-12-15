import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // GitHub Pages project-site path for https://faroffcode.github.io/Tast/
  base: "/Tast/",
  plugins: [react()],
  server: { host: "0.0.0.0" }
});