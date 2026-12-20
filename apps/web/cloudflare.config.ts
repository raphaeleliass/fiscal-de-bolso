import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "fiscal-de-bolso-web",
		domains: ["fdb.raphaelelias.dev"],
		entrypoint: "./worker/index.ts",
		compatibilityDate: "2026-12-01",
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: [
				"/*",
				"!/assets/*",
				"!/theme-init.js",
				"!/favicon*",
				"!/logo-*",
				"!/apple-touch-icon.png",
				"!/fiscal-de-bolso-logo-*",
			],
		},
		env: { ASSETS: bindings.assets() },
	},
});
