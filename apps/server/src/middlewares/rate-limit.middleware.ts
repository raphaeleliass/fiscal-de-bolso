import { hashInvitationToken } from "@fiscal-de-bolso/auth";
import { getIP } from "better-auth/api";
import type { MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { ENV } from "../env.server";
import { isWithinLimit } from "../request-limit";
import { auth } from "../services";

export const minute = 60_000;
export const hour = 60 * minute;
export const day = 24 * hour;

export async function requireQuota(key: string, max: number, windowMs: number) {
	if (!(await isWithinLimit(key, max, windowMs)))
		throw new HTTPException(429, {
			message: "Muitas tentativas. Tente de novo mais tarde.",
		});
}

/** Uses the proxy-owned IP header and Better Auth's IPv6 subnet normalization. */
export function limitByIp(
	scope: string,
	max: number,
	windowMs: number,
): MiddlewareHandler {
	return async (c, next) => {
		if (ENV.NODE_ENV === "production" || c.req.header("x-real-ip")) {
			const ip = getIP(c.req.raw, auth.options) ?? "unknown";
			await requireQuota(`${scope}:ip:${ip}`, max, windowMs);
		}
		await next();
	};
}

// IP rotation must not bypass the login limit for a particular account.
export const limitAuthIdentity: MiddlewareHandler = async (c, next) => {
	let email: unknown;
	try {
		const request = c.req.raw.clone();
		const contentType = request.headers.get("Content-Type") ?? "";
		if (contentType.includes("application/json")) {
			const body = await request.json();
			if (body && typeof body === "object" && "email" in body)
				email = body.email;
		} else email = (await request.formData()).get("email");
	} catch {
		// Better Auth validates malformed and unsupported requests.
	}
	if (typeof email === "string" && email.length <= 254) {
		const reset = c.req.path.endsWith("/request-password-reset");
		await requireQuota(
			`${reset ? "reset-request" : "sign-in"}:email:${await hashInvitationToken(email.trim().toLowerCase())}`,
			reset ? 6 : 15,
			reset ? hour : 15 * minute,
		);
	}
	await next();
};
