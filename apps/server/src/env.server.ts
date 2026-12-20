import { fileURLToPath } from "node:url";

if (process.env.VERCEL === "1") {
	// Vercel Functions do not ship the Varlock CLI executable.
	const { internal } = await import("varlock");
	const graph = await internal.loadEnvGraph({
		entryFilePaths: fileURLToPath(new URL("../.env.schema", import.meta.url)),
		overrideValues: process.env,
		skipCache: true,
	});
	internal.checkForSchemaErrors(graph);
	await graph.resolveEnvValues();
	internal.checkForConfigErrors(graph);
	process.env.__VARLOCK_ENV = JSON.stringify(graph.getSerializedGraph());
	const { initVarlockRuntime } = await import("varlock/init");
	initVarlockRuntime();
} else {
	await import("varlock/auto-load");
}

export { ENV } from "./env";
