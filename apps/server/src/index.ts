import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { ENV } from "./env.server";
import { auth } from "./services";

const app = new OpenAPIHono();

app.use(logger());
app.use(
	"/*",
	cors({
		origin: ENV.CORS_ORIGIN,
		allowMethods: ["GET", "POST", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization"],
		credentials: true,
	}),
);

app.on(["POST", "GET"], "/api/auth/*", async (c) => auth.handler(c.req.raw));

app.openapi(
	createRoute({
		method: "get",
		path: "/",
		responses: {
			200: {
				content: { "text/plain": { schema: z.string() } },
				description: "API disponível",
			},
		},
	}),
	(c) => c.text("OK"),
);

app.doc("/openapi.json", {
	openapi: "3.0.0",
	info: { title: "Fiscal de Bolso API", version: "1.0.0" },
});
app.get("/reference", Scalar({ url: "/openapi.json" }));

export default app;
