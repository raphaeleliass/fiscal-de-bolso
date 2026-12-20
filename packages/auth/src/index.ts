import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import type { Database } from "@fiscal-de-bolso/db";
import { invitation, userAccess } from "@fiscal-de-bolso/db/schema/access";
import * as schema from "@fiscal-de-bolso/db/schema/auth";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { and, eq, gt, isNull, sql } from "drizzle-orm";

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
	sendResetPassword?: (email: string, url: string) => void,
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
				if (
					typeof token !== "string" ||
					token.length > 256 ||
					typeof email !== "string" ||
					email.length > 254
				) {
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
						try {
							if (!token)
								throw new APIError("FORBIDDEN", {
									message: "Convite necessário",
								});
							const hash = await hashInvitationToken(token);
							// Consuming the invitation and assigning access are one atomic statement.
							const claimed = database.$with("claimed").as(
								database
									.update(invitation)
									.set({ acceptedAt: sql`now()` })
									.where(
										and(
											eq(invitation.tokenHash, hash),
											eq(invitation.email, created.email.trim().toLowerCase()),
											gt(invitation.expiresAt, sql`now()`),
											isNull(invitation.acceptedAt),
										),
									)
									.returning({ role: invitation.role }),
							);
							const result = await database
								.with(claimed)
								.insert(userAccess, "userId", "role", "status")
								.select(
									database
										.select({
											userId: sql<string>`${created.id}`.as("user_id"),
											role: claimed.role,
											status: sql<
												"approved" | "pending"
											>`CASE WHEN ${eq(claimed.role, "admin")} THEN 'approved' ELSE 'pending' END`.as(
												"status",
											),
										})
										.from(claimed),
								)
								.returning({ userId: userAccess.userId });
							if (!result.length)
								throw new APIError("FORBIDDEN", {
									message: "Convite inválido ou expirado",
								});
						} catch (error) {
							// A user without access could neither enter nor sign up again.
							await database
								.delete(schema.user)
								.where(eq(schema.user.id, created.id));
							throw error;
						}
					},
				},
			},
		},
		database: drizzleAdapter(database, {
			provider: "pg",
			schema,
		}),
		trustedOrigins: getTrustedOrigins(env),
		emailAndPassword: {
			enabled: true,
			revokeSessionsOnPasswordReset: true,
			sendResetPassword: sendResetPassword
				? async ({ user, url }) => sendResetPassword(user.email, url)
				: undefined,
		},
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.BETTER_AUTH_URL,
		rateLimit: {
			storage: "database",
			customRules: {
				"/sign-in/email": { window: 10, max: 3 },
				"/sign-up/email": { window: 60, max: 3 },
				"/request-password-reset": { window: 60, max: 3 },
			},
		},
		advanced: {
			ipAddress: { ipAddressHeaders: ["x-real-ip"], ipv6Subnet: 64 },
			// Reads a session and its user in one query instead of two.
			database: { joins: true },
			useSecureCookies: !localHttp,
			defaultCookieAttributes: {
				sameSite: "lax",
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
