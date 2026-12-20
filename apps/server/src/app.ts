import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./middlewares/auth.middleware";
import { errorMiddleware } from "./middlewares/error.middleware";
import {
	requireTrustedOrigin,
	trustedOrigins,
} from "./middlewares/origin.middleware";
import {
	hour,
	limitAuthIdentity,
	limitByIp,
	minute,
} from "./middlewares/rate-limit.middleware";
import { validationHook } from "./middlewares/validation.middleware";
import {
	authenticateTelegramWebhook,
	handleTelegramWebhook,
} from "./modules/telegram/bot";
import { registerRoutes } from "./routes";
import { auth } from "./services";

const app = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

// Password reset links carry their token in the path.
app.use(
	logger((line) =>
		console.log(
			line
				.replace(/(\/reset-password\/)[^?\s]+/u, "$1[oculto]")
				.replace(/\?[^\s]*/u, "?[oculto]"),
		),
	),
);
app.use(
	"/*",
	cors({
		origin: trustedOrigins,
		allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization", "X-Invitation-Token"],
		credentials: true,
		maxAge: 600,
	}),
);
app.use("/api/*", secureHeaders({ referrerPolicy: "no-referrer" }));
app.use("/api/*", async (c, next) => {
	c.header("Cache-Control", "no-store");
	await next();
});
// Reject forged webhooks before reading their body. A real but oversized
// update is acknowledged and discarded, avoiding repeated Telegram delivery.
app.post(
	"/api/telegram/webhook",
	authenticateTelegramWebhook,
	bodyLimit({ maxSize: 128 * 1024, onError: (c) => c.json({ ok: true }) }),
	handleTelegramWebhook,
);
app.use(
	"/api/*",
	bodyLimit({
		maxSize: 32 * 1024,
		onError: (c) => c.json({ error: "Dados muito grandes" }, 413),
	}),
);

// Telegram is a separately authenticated integration and has its own budgets.
app.use("/api/*", limitByIp("api", 180, minute));
app.post("/api/auth/sign-in/email", limitAuthIdentity);
app.post("/api/auth/request-password-reset", limitAuthIdentity);
app.use("/api/invitations/*", limitByIp("invitation", 20, hour));
app.use("/api/waitlist/*", limitByIp("waitlist", 10, hour));

app.on(["POST", "GET"], "/api/auth/*", async (c) => auth.handler(c.req.raw));

for (const path of ["/api/admin/*", "/api/expenses/*", "/api/telegram/link*"])
	app.use(path, requireTrustedOrigin);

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
