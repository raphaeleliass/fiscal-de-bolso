import { hashInvitationToken } from "@fiscal-de-bolso/auth";
import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { sendEmail } from "../email";
import { emailTemplate } from "../email-template";
import { ENV } from "../env.server";
import { type AppEnv, requireAdmin } from "../middlewares/auth.middleware";
import { hour, requireQuota } from "../middlewares/rate-limit.middleware";
import { WaitlistRepository } from "../modules/waitlist/waitlist.repository";
import {
	waitlistInput,
	waitlistRemovalConfirmInput,
	waitlistRemovalRequestInput,
} from "../modules/waitlist/waitlist.schema";
import { WaitlistService } from "../modules/waitlist/waitlist.service";
import { isWithinLimit } from "../request-limit";
import { runInBackground } from "../run-in-background";
import { db } from "../services";
import { pageQuery, pageSize } from "./pagination";

const oneHourMs = 60 * 60 * 1000;
// Anyone can trigger these e-mails, so they get a small share of the sending
// quota that invitations and password resets depend on.
const maxRemovalEmailsPerDay = 30;

async function sendRemovalEmail(email: string, removalUrl: string) {
	const address = await hashInvitationToken(email);
	if (!(await isWithinLimit(`removal-email:${address}`, 1, oneHourMs))) return;
	const canSend = await isWithinLimit(
		"removal-email",
		maxRemovalEmailsPerDay,
		24 * oneHourMs,
	);
	if (!canSend) throw new Error("Teto diário de e-mails de remoção atingido");
	// Resend drops repeated sends with the same idempotency key, so the same
	// address gets at most one removal email per hour, however often the form
	// is submitted for it. Hashed because the key is capped at 256 characters.
	const currentHour = Math.floor(Date.now() / oneHourMs);
	await sendEmail(
		email,
		"Remover seu e-mail da lista de espera do Fiscal de Bolso",
		`Recebemos um pedido para remover este e-mail da lista de espera. Abra este link em até 24 horas para confirmar: ${removalUrl}\n\nSe não foi você, ignore este e-mail; nada será removido.`,
		`waitlist-removal:${address}:${currentHour}`,
		emailTemplate({
			eyebrow: "PRIVACIDADE",
			title: "Remover da lista de espera.",
			message:
				"Recebemos um pedido para remover este e-mail da lista de espera do Fiscal de Bolso. Confirme pelo link abaixo.",
			button: "Confirmar remoção",
			url: removalUrl,
			note: "Este link expira em 24 horas. Se você não fez esse pedido, ignore este e-mail; nada será removido.",
		}),
	);
}

const repository = new WaitlistRepository(db);
const service = new WaitlistService(repository, {
	signingSecret: ENV.BETTER_AUTH_SECRET,
	webOrigin: ENV.CORS_ORIGIN,
	// In the background, so neither a failure nor the delay reveals that the
	// address is on the list.
	sendRemovalLink: async (email, removalUrl) =>
		runInBackground(sendRemovalEmail(email, removalUrl)),
});

export function registerWaitlistRoutes(app: OpenAPIHono<AppEnv>) {
	app.openapi(
		createRoute({
			method: "post",
			path: "/api/waitlist",
			request: {
				body: { content: { "application/json": { schema: waitlistInput } } },
			},
			responses: { 200: { description: "Inscrição recebida" } },
		}),
		async (c) => {
			await requireQuota("waitlist:global", 300, hour);
			await service.create(c.req.valid("json").email);
			return c.json({ ok: true });
		},
	);
	app.openapi(
		createRoute({
			method: "post",
			path: "/api/waitlist/removal-request",
			request: {
				body: {
					content: {
						"application/json": { schema: waitlistRemovalRequestInput },
					},
				},
			},
			responses: {
				200: {
					description:
						"Pedido recebido; um link é enviado se o e-mail estiver na lista",
				},
			},
		}),
		async (c) => {
			await service.requestRemoval(c.req.valid("json").email);
			return c.json({ ok: true });
		},
	);
	app.openapi(
		createRoute({
			method: "post",
			path: "/api/waitlist/removal",
			request: {
				body: {
					content: {
						"application/json": { schema: waitlistRemovalConfirmInput },
					},
				},
			},
			responses: {
				200: { description: "E-mail removido da lista de espera" },
				400: { description: "Link de remoção inválido ou expirado" },
			},
		}),
		async (c) => {
			await service.confirmRemoval(c.req.valid("json"));
			return c.json({ ok: true });
		},
	);
	app.openapi(
		createRoute({
			method: "get",
			path: "/api/admin/waitlist",
			middleware: requireAdmin,
			request: { query: pageQuery },
			responses: { 200: { description: "Lista de espera" } },
		}),
		async (c) => {
			return c.json(
				await repository.list(c.req.valid("query").offset, pageSize),
			);
		},
	);
}
