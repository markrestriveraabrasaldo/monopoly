import react from "@vitejs/plugin-react";
import { runnerImport, type Plugin } from "vite";
import { defineConfig } from "vitest/config";

/**
 * Puts the start page's title, flags and street into index.html, so a slow TV shows them at once and not
 * only after the app's code has run. React then draws the same page in their place. The parts that can
 * differ from screen to screen are there too, but hidden, so nothing moves when the real ones appear.
 */
function firstPicture(): Plugin {
  return {
    name: "first-picture",
    apply: "build",
    async transformIndexHtml(html) {
      const { module } = await runnerImport<typeof import("./src/firstPicture")>("./src/firstPicture.tsx", { plugins: [react()], configFile: false });
      return html.replace('<div id="root"></div>', () => `<div id="root"><div class="first-picture" aria-hidden="true" inert>${module.firstPicture()}</div></div>`);
    },
  };
}

export default defineConfig({
  plugins: [react(), firstPicture()],
  server: { proxy: { "/api": { target: "http://localhost:8787", ws: true } } },
  test: { environment: "jsdom", include: ["test/**/*.test.{ts,tsx}"], setupFiles: ["test/setup.ts"] },
});
