import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development, /api calls go to the backend so the browser sees a single origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: { "/api": process.env.VITE_DEV_API_TARGET || "http://localhost:5000" },
  },
});
