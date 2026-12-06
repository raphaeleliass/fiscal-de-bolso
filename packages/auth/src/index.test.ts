import assert from "node:assert/strict";
import { test } from "node:test";
import { createDb } from "@fiscal-de-bolso/db";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { hashPassword } from "better-auth/crypto";
import { type AuthConfig, createAuth, getTrustedOrigins } from "./index";

const env = {
	NODE_ENV: "development",
	BETTER_AUTH_URL: "http://localhost:3000",
	BETTER_AUTH_SECRET: "local-test-secret-at-least-32-characters",
	CORS_ORIGIN: "http://localhost:3001",
	DEV_ORIGIN: "http://100.71.172.16:3001",
} satisfies AuthConfig;
const database = createDb({
	DATABASE_URL: "postgresql://test:test@localhost/test",
});

test("origem adicional e cookies HTTP ficam restritos ao desenvolvimento", () => {
	assert.deepEqual(getTrustedOrigins(env), [env.CORS_ORIGIN, env.DEV_ORIGIN]);
	for (const config of [
		{ ...env, NODE_ENV: "production" },
		{ ...env, NODE_ENV: undefined },
	]) {
		assert.deepEqual(getTrustedOrigins(config), [env.CORS_ORIGIN]);
		const options = createAuth(config, database).options;
		assert.equal(options.advanced?.useSecureCookies, true);
		assert.equal(options.advanced?.defaultCookieAttributes?.secure, true);
		assert.equal(options.advanced?.defaultCookieAttributes?.sameSite, "none");
	}
	const https = createAuth(
		{ ...env, BETTER_AUTH_URL: "https://api.example.com" },
		database,
	);
	assert.equal(https.options.advanced?.useSecureCookies, true);
});

test("login HTTP da origem móvel mantém sessão e rejeita origens externas", async () => {
	const now = new Date();
	const options = createAuth(env, database).options;
	const auth = betterAuth({
		...options,
		database: memoryAdapter({
			user: [
				{
					id: "mobile-user",
					name: "Teste",
					email: "mobile@example.test",
					emailVerified: true,
					createdAt: now,
					updatedAt: now,
				},
			],
			account: [
				{
					id: "mobile-account",
					accountId: "mobile-user",
					userId: "mobile-user",
					providerId: "credential",
					password: await hashPassword("local-test-password"),
					createdAt: now,
					updatedAt: now,
				},
			],
			session: [],
		}),
	});
	const signIn = (origin: string) =>
		auth.handler(
			new Request(`${env.BETTER_AUTH_URL}/api/auth/sign-in/email`, {
				method: "POST",
				headers: { Origin: origin, "Content-Type": "application/json" },
				body: JSON.stringify({
					email: "mobile@example.test",
					password: "local-test-password",
				}),
			}),
		);
	assert.equal((await signIn("https://untrusted.example")).status, 403);
	const response = await signIn(env.DEV_ORIGIN);
	assert.equal(response.status, 200);
	const cookies = response.headers.getSetCookie();
	assert.ok(
		cookies.some((cookie) => cookie.startsWith("better-auth.session_token=")),
	);
	assert.ok(cookies.every((cookie) => !/;\s*secure\b/i.test(cookie)));
	assert.ok(cookies.some((cookie) => /SameSite=Lax/i.test(cookie)));
	const session = await auth.handler(
		new Request(`${env.BETTER_AUTH_URL}/api/auth/get-session`, {
			headers: {
				Origin: env.DEV_ORIGIN,
				Cookie: cookies.map((cookie) => cookie.split(";")[0]).join("; "),
			},
		}),
	);
	assert.equal(session.status, 200);
	assert.partialDeepStrictEqual(await session.json(), {
		user: { id: "mobile-user" },
	});
});
