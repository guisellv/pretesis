import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiUrl = process.env.API_URL ?? "http://localhost:3001";

export default defineConfig({
    plugins: [react()],
    server: {
        host: "0.0.0.0",
        port: 4173,
        proxy: {
            "/api": apiUrl,
        },
    },
    preview: {
        host: "0.0.0.0",
        port: 4173,
        proxy: {
            "/api": apiUrl,
        },
    },
});
