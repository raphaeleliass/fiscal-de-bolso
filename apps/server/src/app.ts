import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { errorMiddleware } from "./middlewares/error.middleware";
import {
	requireTrustedOrigin,
	trustedOrigins,
} from "./middlewares/origin.middleware";
import { limitByIp } from "./middlewares/rate-limit.middleware";
import { validationHook } from "./middlewares/validation.middleware";
import { handleTelegramWebhook } from "./modules/telegram/bot";
import { registerRoutes } from "./routes";
import { auth } from "./services";

const app = new OpenAPIHono({ defaultHook: validationHook });

// Password reset links carry their token in the path.
app.use(
	logger((line) =>
		console.log(line.replace(/(\/reset-password\/)[^?\s]+/u, "$1[oculto]")),
	),
);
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

for (const path of ["/api/admin/*", "/api/expenses/*", "/api/telegram/link*"])
	app.use(path, requireTrustedOrigin);
app.use("/api/waitlist/*", limitByIp);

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
