import type { MiddlewareHandler } from "hono";
import { isWithinLimit } from "../request-limit";

const oneHourMs = 60 * 60 * 1000;
const maxRequestsPerHour = 10;

/** Limits the public forms per visitor. Vercel sets `x-real-ip` itself. */
export const limitByIp: MiddlewareHandler = async (c, next) => {
	const ip = c.req.header("x-real-ip");
	// Only local requests arrive without it.
	if (ip && !(await isWithinLimit(`ip:${ip}`, maxRequestsPerHour, oneHourMs)))
		return c.json(
			{ error: "Muitas tentativas. Tente de novo mais tarde." },
			429,
		);
	await next();
};
