import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** `pnpm sandbox` only: the same game with the test page as its start. The normal build never reads src/sandbox. */
export default defineConfig({
  plugins: [
    react(),
    {
      name: "sandbox-page",
      transformIndexHtml: { order: "pre", handler: (html) => html.replace("/src/main.tsx", "/src/sandbox/main.tsx").replace("<title>", "<title>Test sandbox: ") },
    },
  ],
  build: { outDir: "dist-sandbox" },
});
