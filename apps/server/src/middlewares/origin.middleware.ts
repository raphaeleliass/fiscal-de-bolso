import { getTrustedOrigins } from "@fiscal-de-bolso/auth";
import type { MiddlewareHandler } from "hono";
import { ENV } from "../env.server";

export const trustedOrigins = getTrustedOrigins(ENV);

export const requireTrustedOrigin: MiddlewareHandler = async (c, next) => {
	const origin = c.req.header("Origin");
	if (origin && !trustedOrigins.includes(origin))
		return c.json({ error: "Origem não permitida" }, 403);
	await next();
};
