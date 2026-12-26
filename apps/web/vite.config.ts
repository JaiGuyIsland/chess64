import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/** Emits precache.json (every JS/CSS file in the build) so the service worker can cache the whole app for offline play. */
function precacheList(): Plugin {
  return {
    name: "chess64-precache-list",
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f));
      this.emitFile({ type: "asset", fileName: "precache.json", source: JSON.stringify(files) });
    },
  };
}

// base "./" makes the build work from any GitHub Pages URL (user.github.io/<repo>/).
// The build is emitted into ../../docs so GitHub Pages can serve it from the "/docs" folder.
export default defineConfig({
  base: "./",
  plugins: [react(), precacheList()],
  build: { outDir: "../../docs", emptyOutDir: true },
});
