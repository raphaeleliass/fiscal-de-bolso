import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import type { Database } from "@fiscal-de-bolso/db";
import { invitation, userAccess } from "@fiscal-de-bolso/db/schema/access";
import * as schema from "@fiscal-de-bolso/db/schema/auth";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { and, eq, gt, isNull } from "drizzle-orm";

export type AuthConfig = {
	NODE_ENV?: string;
	DEV_ORIGIN?: string;
	BETTER_AUTH_URL: string;
	BETTER_AUTH_SECRET: string;
	CORS_ORIGIN: string;
};

export function createAuth(
	env: AuthConfig,
	database: Database,
	desktopOrigins: readonly string[] = [],
	sendResetPassword?: (email: string, url: string) => Promise<void>,
) {
	const localHttp =
		env.NODE_ENV === "development" &&
		new URL(env.BETTER_AUTH_URL).protocol === "http:";
	return betterAuth({
		hooks: {
			before: createAuthMiddleware(async (ctx) => {
				if (ctx.path !== "/sign-up/email") return;
				const token = ctx.headers?.get("x-invitation-token");
				const email = ctx.body?.email;
				if (typeof token !== "string" || typeof email !== "string") {
					throw new APIError("FORBIDDEN", { message: "Convite necessário" });
				}
				const hash = await hashInvitationToken(token);
				const [found] = await database
					.select()
					.from(invitation)
					.where(
						and(
							eq(invitation.tokenHash, hash),
							eq(invitation.email, email.trim().toLowerCase()),
							gt(invitation.expiresAt, new Date()),
							isNull(invitation.acceptedAt),
						),
					)
					.limit(1);
				if (!found)
					throw new APIError("FORBIDDEN", {
						message: "Convite inválido ou expirado",
					});
			}),
		},
		databaseHooks: {
			user: {
				create: {
					after: async (created, ctx) => {
						const token = ctx?.headers?.get("x-invitation-token");
						if (!token) return;
						const hash = await hashInvitationToken(token);
						const [accepted] = await database
							.select()
							.from(invitation)
							.where(
								and(
									eq(invitation.tokenHash, hash),
									isNull(invitation.acceptedAt),
								),
							)
							.limit(1);
						if (!accepted) return;
						await database.insert(userAccess).values({
							userId: created.id,
							role: accepted.role,
							status: accepted.role === "admin" ? "approved" : "pending",
						});
						await database
							.update(invitation)
							.set({ acceptedAt: new Date() })
							.where(eq(invitation.id, accepted.id));
					},
				},
			},
		},
		database: drizzleAdapter(database, {
			provider: "pg",
			schema,
		}),
		trustedOrigins: [...getTrustedOrigins(env), ...desktopOrigins],
		emailAndPassword: {
			enabled: true,
			revokeSessionsOnPasswordReset: true,
			sendResetPassword: sendResetPassword
				? ({ user, url }) => sendResetPassword(user.email, url)
				: undefined,
		},
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.BETTER_AUTH_URL,
		advanced: {
			useSecureCookies: !localHttp,
			defaultCookieAttributes: {
				sameSite: localHttp ? "lax" : "none",
				secure: !localHttp,
				httpOnly: true,
			},
		},
		plugins: [],
	});
}

export function getTrustedOrigins(env: AuthConfig): string[] {
	return [
		env.CORS_ORIGIN,
		...(env.NODE_ENV === "development" && env.DEV_ORIGIN
			? [env.DEV_ORIGIN]
			: []),
	];
}

export async function hashInvitationToken(token: string) {
	const bytes = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(token),
	);
	return Buffer.from(bytes).toString("hex");
}

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
