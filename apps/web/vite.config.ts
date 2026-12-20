import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode, command, isPreview }) => ({
	server: {
		host: "0.0.0.0",
		port: 3001,
		proxy: {
			"/api": {
				target: loadEnv(mode, import.meta.dirname, "VITE_").VITE_SERVER_URL,
				changeOrigin: true,
			},
		},
	},
	resolve: {
		tsconfigPaths: true,
	},
	plugins: [
		...(command === "build" || isPreview ? [cloudflare()] : []),
		tailwindcss(),
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
		}),
		react(),
	],
}));

import { cloudflare } from "@cloudflare/vite-plugin";
