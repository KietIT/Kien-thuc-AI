import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync } from "node:fs";
const remoteMedia = !existsSync("public/pilot/16-02.mp4") || process.env.NETLIFY === "true";
export default defineConfig({
  define: {
    "import.meta.env.ATLAS_REMOTE_MEDIA": JSON.stringify(remoteMedia),
  },
  plugins: [react()],
  server: {
    watch: { ignored: ["**/.ocr/**", "**/dist/**", "**/public/lessons/**"] },
  },
});
