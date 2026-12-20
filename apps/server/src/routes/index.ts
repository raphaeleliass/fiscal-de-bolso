import type { OpenAPIHono } from "@hono/zod-openapi";
import type { AppEnv } from "../middlewares/auth.middleware";
import { registerAccessRoutes } from "./access.routes";
import { registerWaitlistRoutes } from "./waitlist.routes";

export function registerRoutes(app: OpenAPIHono<AppEnv>) {
	registerWaitlistRoutes(app);
	registerAccessRoutes(app);
}
