import { expense } from "@fiscal-de-bolso/db/schema/expense";
import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import { and, desc, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { ENV } from "../env.server";
import {
	type AppEnv,
	requireAdmin,
	requireApprovedUser,
	requireUser,
} from "../middlewares/auth.middleware";
import { day, hour, requireQuota } from "../middlewares/rate-limit.middleware";
import {
	confirmTelegramLink,
	createInvitation,
	createTelegramLink,
	getTelegramLink,
	listTelegramLinks,
	listUsers,
	revokeTelegramLink,
	updateTelegramStatus,
	updateUserStatus,
	validateInvitation,
} from "../modules/access/access.service";
import { resolveCategoryForUser } from "../modules/expenses/expense.service";
import { db } from "../services";
import { pageQuery, pageSize } from "./pagination";

const idParam = z.object({ id: z.uuid() });
const userIdParam = z.object({ id: z.string().min(1).max(128) });
const emailInput = z.object({ email: z.email().max(254) });
const statusInput = z.object({ status: z.enum(["approved", "rejected"]) });
const userStatusInput = statusInput.extend({
	expectedStatus: z.enum(["pending", "approved", "rejected"]).optional(),
});
const jsonBody = <
	T extends typeof emailInput | typeof statusInput | typeof userStatusInput,
>(
	schema: T,
) => ({ content: { "application/json": { schema } } });

const expenseId = z.object({ id: z.string().min(1).max(100) });
// Allows a few minutes of clock drift between the browser and the server.
const futureToleranceMs = 5 * 60 * 1000;
const earliestRecordedAt = Date.UTC(2000, 0, 1);
const recordedAtInput = z.iso.datetime({ offset: true }).refine(
	(isoDate) => {
		const timestamp = Date.parse(isoDate);
		return (
			timestamp >= earliestRecordedAt &&
			timestamp <= Date.now() + futureToleranceMs
		);
	},
	{ message: "A data da despesa não pode estar no futuro" },
);
const expenseInput = z.object({
	description: z.string().trim().min(1).max(200),
	category: z.string().trim().max(60),
	amountCents: z.number().int().min(1).max(999_999_999),
	recordedAt: recordedAtInput.optional(),
});

const expenseColumns = {
	id: expense.id,
	description: expense.description,
	category: expense.category,
	amountCents: expense.amountCents,
	recordedAt: expense.recordedAt,
};

export function registerAccessRoutes(app: OpenAPIHono<AppEnv>) {
	app.openapi(
		createRoute({
			middleware: requireApprovedUser,
			method: "get",
			path: "/api/expenses",
			request: { query: pageQuery },
			responses: { 200: { description: "Despesas da conta" } },
		}),
		async (c) => {
			const user = c.get("user");
			return c.json(
				await db
					.select(expenseColumns)
					.from(expense)
					.where(eq(expense.userId, user.id))
					.orderBy(desc(expense.recordedAt), desc(expense.id))
					.limit(pageSize)
					.offset(c.req.valid("query").offset),
			);
		},
	);
	app.openapi(
		createRoute({
			middleware: requireApprovedUser,
			method: "post",
			path: "/api/expenses",
			request: {
				body: {
					required: true,
					content: {
						"application/json": {
							schema: expenseInput.extend({
								id: z.string().regex(/^[a-f0-9]{32}$/),
							}),
						},
					},
				},
			},
			responses: { 201: { description: "Despesa criada" } },
		}),
		async (c) => {
			const user = c.get("user");
			const { id, category, recordedAt, ...fields } = c.req.valid("json");
			await requireQuota(`expense-write:${user.id}`, 120, hour);
			const [created] = await db
				.insert(expense)
				.values({
					...fields,
					id,
					category: await resolveCategoryForUser(user.id, category),
					userId: user.id,
					recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
				})
				.onConflictDoNothing()
				.returning(expenseColumns);
			if (created) return c.json(created, 201);
			const [existing] = await db
				.select(expenseColumns)
				.from(expense)
				.where(and(eq(expense.id, id), eq(expense.userId, user.id)))
				.limit(1);
			if (!existing)
				throw new HTTPException(409, {
					message: "Não foi possível criar a despesa",
				});
			return c.json(existing, 201);
		},
	);
	app.openapi(
		createRoute({
			middleware: requireApprovedUser,
			method: "patch",
			path: "/api/expenses/{id}",
			request: {
				params: expenseId,
				body: {
					required: true,
					content: {
						"application/json": {
							schema: expenseInput.partial({ amountCents: true }),
						},
					},
				},
			},
			responses: { 200: { description: "Despesa atualizada" } },
		}),
		async (c) => {
			const user = c.get("user");
			const { category, recordedAt, ...fields } = c.req.valid("json");
			await requireQuota(`expense-write:${user.id}`, 120, hour);
			const [updated] = await db
				.update(expense)
				.set({
					...fields,
					category: await resolveCategoryForUser(user.id, category),
					...(recordedAt ? { recordedAt: new Date(recordedAt) } : {}),
				})
				.where(
					and(
						eq(expense.id, c.req.valid("param").id),
						eq(expense.userId, user.id),
					),
				)
				.returning(expenseColumns);
			if (!updated)
				throw new HTTPException(404, { message: "Despesa não encontrada" });
			return c.json(updated);
		},
	);

	app.openapi(
		createRoute({
			middleware: requireApprovedUser,
			method: "delete",
			path: "/api/expenses/{id}",
			request: { params: expenseId },
			responses: { 200: { description: "Despesa excluída" } },
		}),
		async (c) => {
			const user = c.get("user");
			await requireQuota(`expense-write:${user.id}`, 120, hour);
			await db
				.delete(expense)
				.where(
					and(
						eq(expense.id, c.req.valid("param").id),
						eq(expense.userId, user.id),
					),
				);
			return c.json({ ok: true });
		},
	);

	app.openapi(
		createRoute({
			method: "post",
			path: "/api/invitations/validate",
			request: {
				body: {
					content: {
						"application/json": {
							schema: z.object({ token: z.string().min(1).max(256) }),
						},
					},
				},
			},
			responses: { 200: { description: "Validade do convite" } },
		}),
		async (c) => c.json(await validateInvitation(c.req.valid("json").token)),
	);

	app.openapi(
		createRoute({
			middleware: requireUser,
			method: "get",
			path: "/api/access/me",
			responses: {
				200: { description: "Acesso atual" },
				401: { description: "Não autenticado" },
			},
		}),
		async (c) => {
			const user = c.get("user");
			const access = c.get("access");
			return c.json({
				user,
				access,
				telegram: await getTelegramLink(user.id),
				telegramBotUrl:
					ENV.TELEGRAM_BOT_USERNAME &&
					ENV.TELEGRAM_BOT_TOKEN &&
					ENV.TELEGRAM_WEBHOOK_SECRET
						? `https://t.me/${encodeURIComponent(ENV.TELEGRAM_BOT_USERNAME)}`
						: null,
			});
		},
	);
	app.openapi(
		createRoute({
			middleware: requireAdmin,
			method: "post",
			path: "/api/admin/invitations",
			request: { body: jsonBody(emailInput) },
			responses: { 200: { description: "Convite enviado" } },
		}),
		async (c) => {
			const user = c.get("user");
			await requireQuota(`invitation-send:${user.id}`, 20, day);
			await requireQuota("invitation-send:global", 40, day);
			return c.json(await createInvitation(c.req.valid("json").email));
		},
	);
	app.openapi(
		createRoute({
			middleware: requireAdmin,
			method: "get",
			path: "/api/admin/users",
			request: { query: pageQuery },
			responses: { 200: { description: "Usuários" } },
		}),
		async (c) => {
			return c.json(await listUsers(c.req.valid("query").offset, pageSize));
		},
	);
	app.openapi(
		createRoute({
			middleware: requireAdmin,
			method: "post",
			path: "/api/admin/users/{id}/status",
			request: { params: userIdParam, body: jsonBody(userStatusInput) },
			responses: { 200: { description: "Estado atualizado" } },
		}),
		async (c) => {
			return c.json(
				await updateUserStatus(
					c.req.valid("param").id,
					c.req.valid("json").status,
					c.req.valid("json").expectedStatus,
				),
			);
		},
	);
	app.openapi(
		createRoute({
			middleware: requireApprovedUser,
			method: "post",
			path: "/api/telegram/link",
			responses: { 200: { description: "Link para o bot" } },
		}),
		async (c) => {
			const user = c.get("user");
			await requireQuota(`telegram-link:${user.id}`, 10, hour);
			return c.json(await createTelegramLink(user.id));
		},
	);
	app.openapi(
		createRoute({
			middleware: requireUser,
			method: "delete",
			path: "/api/telegram/link",
			responses: { 200: { description: "Vínculo removido" } },
		}),
		async (c) => {
			const user = c.get("user");
			await revokeTelegramLink(user.id);
			return c.json({ ok: true });
		},
	);
	app.openapi(
		createRoute({
			middleware: requireApprovedUser,
			method: "post",
			path: "/api/telegram/link/{id}/confirm",
			request: { params: idParam },
			responses: { 200: { description: "Vínculo confirmado" } },
		}),
		async (c) => {
			const user = c.get("user");
			return c.json(
				await confirmTelegramLink(user.id, c.req.valid("param").id),
			);
		},
	);
	app.openapi(
		createRoute({
			middleware: requireAdmin,
			method: "get",
			path: "/api/admin/telegram-links",
			request: { query: pageQuery },
			responses: { 200: { description: "Vínculos Telegram" } },
		}),
		async (c) => {
			return c.json(
				await listTelegramLinks(c.req.valid("query").offset, pageSize),
			);
		},
	);
	app.openapi(
		createRoute({
			middleware: requireAdmin,
			method: "post",
			path: "/api/admin/telegram-links/{id}/status",
			request: { params: idParam, body: jsonBody(statusInput) },
			responses: { 200: { description: "Vínculo atualizado" } },
		}),
		async (c) => {
			return c.json(
				await updateTelegramStatus(
					c.req.valid("param").id,
					c.req.valid("json").status,
				),
			);
		},
	);
}
