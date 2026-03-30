import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import path from "path";

export default defineConfig({
  plugins: [tailwindcss(), react(), svgr()],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  server: {
    proxy: {
      "/users": "http://localhost:3000",
      "/auth": "http://localhost:3000",
      "/follower": "http://localhost:3000",
      "/profiles": "http://localhost:3000",
      "/uploads": "http://localhost:3000",
    },
  },
});
