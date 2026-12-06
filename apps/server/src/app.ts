import { getTrustedOrigins } from "@fiscal-de-bolso/auth";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { ENV } from "./env.server";
import { errorMiddleware } from "./middlewares/error.middleware";
import { validationHook } from "./middlewares/validation.middleware";
import { handleTelegramWebhook } from "./modules/telegram/bot";
import { registerRoutes } from "./routes";
import { auth } from "./services";

const app = new OpenAPIHono({ defaultHook: validationHook });
const trustedOrigins = getTrustedOrigins(ENV);

app.use(logger());
app.use(
	"/*",
	cors({
		origin: trustedOrigins,
		allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization", "X-Invitation-Token"],
		credentials: true,
	}),
);

app.on(["POST", "GET"], "/api/auth/*", async (c) => auth.handler(c.req.raw));
app.post("/api/telegram/webhook", handleTelegramWebhook);

app.use("/api/admin/*", async (c, next) => {
	const origin = c.req.header("Origin");
	if (origin && !trustedOrigins.includes(origin))
		return c.json({ error: "Origem não permitida" }, 403);
	await next();
});
app.use("/api/expenses/*", async (c, next) => {
	const origin = c.req.header("Origin");
	if (origin && !trustedOrigins.includes(origin))
		return c.json({ error: "Origem não permitida" }, 403);
	await next();
});
app.use("/api/telegram/link*", async (c, next) => {
	const origin = c.req.header("Origin");
	if (origin && !trustedOrigins.includes(origin))
		return c.json({ error: "Origem não permitida" }, 403);
	await next();
});

app.onError(errorMiddleware);
registerRoutes(app);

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
