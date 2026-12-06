import type { OpenAPIHono } from "@hono/zod-openapi";
import { registerAccessRoutes } from "./access.routes";
import { registerWaitlistRoutes } from "./waitlist.routes";

export function registerRoutes(app: OpenAPIHono) {
	registerWaitlistRoutes(app);
	registerAccessRoutes(app);
}
