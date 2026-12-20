import { userAccess } from "@fiscal-de-bolso/db/schema/access";
import { eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { auth, db } from "../services";
import { minute, requireQuota } from "./rate-limit.middleware";

type AuthSession = typeof auth.$Infer.Session;

type AuthenticatedEnv = {
	Variables: {
		user: AuthSession["user"];
		session: AuthSession["session"];
		access: typeof userAccess.$inferSelect;
	};
};

// Public routes have no authenticated identity. Route middleware narrows the context.
export type AppEnv = {
	Variables: Partial<AuthenticatedEnv["Variables"]>;
};

function requireAccess(level: "user" | "approved" | "admin") {
	return createMiddleware<AuthenticatedEnv>(async (c, next) => {
		const { response: current, headers } = await auth.api.getSession({
			headers: c.req.raw.headers,
			returnHeaders: true,
		});
		for (const cookie of headers.getSetCookie())
			c.header("Set-Cookie", cookie, { append: true });
		if (!current)
			throw new HTTPException(401, { message: "Sessão necessária" });

		await requireQuota(`account:${current.user.id}`, 180, minute);
		const [access] = await db
			.select()
			.from(userAccess)
			.where(eq(userAccess.userId, current.user.id))
			.limit(1);
		if (!access)
			throw new HTTPException(403, { message: "Acesso não autorizado" });
		if (
			level === "admin" &&
			(access.role !== "admin" || access.status !== "approved")
		)
			throw new HTTPException(403, {
				message: "Acesso de administrador necessário",
			});
		if (level === "approved" && access.status !== "approved")
			throw new HTTPException(403, { message: "Conta sem acesso aprovado" });

		c.set("user", current.user);
		c.set("session", current.session);
		c.set("access", access);
		await next();
	});
}

export const requireUser = requireAccess("user");
export const requireApprovedUser = requireAccess("approved");
export const requireAdmin = requireAccess("admin");
