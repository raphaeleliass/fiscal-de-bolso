import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";
import { sendEmail } from "../email";
import { emailTemplate } from "../email-template";
import { ENV } from "../env.server";
import { requireAdmin } from "../modules/access/access.service";
import { WaitlistController } from "../modules/waitlist/waitlist.controller";
import { WaitlistRepository } from "../modules/waitlist/waitlist.repository";
import {
	waitlistInput,
	waitlistRemovalConfirmInput,
	waitlistRemovalRequestInput,
} from "../modules/waitlist/waitlist.schema";
import { WaitlistService } from "../modules/waitlist/waitlist.service";
import { db } from "../services";

const oneHourMs = 60 * 60 * 1000;

async function sendRemovalLink(email: string, removalUrl: string) {
	if (!ENV.RESEND_API_KEY || !ENV.EMAIL_FROM) {
		throw new HTTPException(503, {
			message: "Envio de e-mail não configurado",
		});
	}
	// Resend drops repeated sends with the same idempotency key, so the same
	// address gets at most one removal email per hour, however often the form
	// is submitted for it.
	const currentHour = Math.floor(Date.now() / oneHourMs);
	try {
		await sendEmail(
			email,
			"Remover seu e-mail da lista de espera do Fiscal de Bolso",
			`Recebemos um pedido para remover este e-mail da lista de espera. Abra este link em até 24 horas para confirmar: ${removalUrl}\n\nSe não foi você, ignore este e-mail; nada será removido.`,
			`waitlist-removal:${email}:${currentHour}`,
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
	} catch (error) {
		console.error(error);
		throw new HTTPException(502, {
			message: "Não foi possível enviar o e-mail de remoção",
		});
	}
}

const repository = new WaitlistRepository(db);
const controller = new WaitlistController(
	new WaitlistService(repository, {
		signingSecret: ENV.BETTER_AUTH_SECRET,
		webOrigin: ENV.CORS_ORIGIN,
		sendRemovalLink,
	}),
);

export function registerWaitlistRoutes(app: OpenAPIHono) {
	app.openapi(
		createRoute({
			method: "post",
			path: "/api/waitlist",
			request: {
				body: { content: { "application/json": { schema: waitlistInput } } },
			},
			responses: { 200: { description: "Inscrição recebida" } },
		}),
		(c) => controller.create(c.req.valid("json").email, c),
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
		(c) => controller.requestRemoval(c.req.valid("json").email, c),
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
		(c) => controller.confirmRemoval(c.req.valid("json"), c),
	);
	app.openapi(
		createRoute({
			method: "get",
			path: "/api/admin/waitlist",
			responses: { 200: { description: "Lista de espera" } },
		}),
		async (c) => {
			await requireAdmin(c.req.raw.headers);
			return c.json(await repository.list());
		},
	);
}
