import { hashInvitationToken } from "@fiscal-de-bolso/auth";
import {
	invitation,
	telegramLink,
	userAccess,
} from "@fiscal-de-bolso/db/schema/access";
import { user } from "@fiscal-de-bolso/db/schema/auth";
import { and, eq, gt, isNull } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { sendEmail } from "../../email";
import { emailTemplate } from "../../email-template";
import { ENV } from "../../env.server";
import { auth, db } from "../../services";
import { maskEmail } from "./mask-email";

export async function requireUser(headers: Headers) {
	const session = await auth.api.getSession({ headers });
	if (!session) throw new HTTPException(401, { message: "Sessão necessária" });
	const [access] = await db
		.select()
		.from(userAccess)
		.where(eq(userAccess.userId, session.user.id))
		.limit(1);
	if (!access)
		throw new HTTPException(403, { message: "Acesso não autorizado" });
	return { session, access };
}

export async function requireApprovedUser(headers: Headers) {
	const current = await requireUser(headers);
	if (current.access.status !== "approved")
		throw new HTTPException(403, { message: "Conta sem acesso aprovado" });
	return current;
}

export async function requireAdmin(headers: Headers) {
	const current = await requireUser(headers);
	if (current.access.role !== "admin" || current.access.status !== "approved") {
		throw new HTTPException(403, {
			message: "Acesso de administrador necessário",
		});
	}
	return current;
}

export async function createInvitation(
	email: string,
	role: "admin" | "member" = "member",
) {
	if (!ENV.RESEND_API_KEY || !ENV.EMAIL_FROM) {
		throw new HTTPException(503, {
			message: "Envio de e-mail não configurado",
		});
	}
	const normalized = email.trim().toLowerCase();
	const [existing] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, normalized))
		.limit(1);
	if (existing)
		throw new HTTPException(409, { message: "Conta já cadastrada" });
	const token =
		crypto.randomUUID().replaceAll("-", "") +
		crypto.randomUUID().replaceAll("-", "");
	const id = crypto.randomUUID();
	await db.insert(invitation).values({
		id,
		email: normalized,
		tokenHash: await hashInvitationToken(token),
		role,
		expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
	});
	const link = new URL(`/login?invite=${token}`, ENV.CORS_ORIGIN).toString();
	try {
		await sendEmail(
			normalized,
			"Convite para o Fiscal de Bolso",
			`Você recebeu um convite para criar sua conta. Abra este link em até 48 horas: ${link}`,
			id,
			emailTemplate({
				eyebrow: "CONVITE",
				title: "Seu convite chegou.",
				message:
					"Você foi convidado para criar sua conta no Fiscal de Bolso. Acesse o link abaixo para começar.",
				button: "Criar minha conta",
				url: link,
				note: "Este convite é pessoal e expira em 48 horas. Se você não esperava este e-mail, pode ignorá-lo.",
			}),
		);
	} catch (error) {
		await db.delete(invitation).where(eq(invitation.id, id));
		console.error(error);
		throw new HTTPException(502, {
			message: "Não foi possível enviar o convite",
		});
	}
	return { id, email: normalized };
}

export async function listUsers() {
	return db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			role: userAccess.role,
			status: userAccess.status,
		})
		.from(userAccess)
		.innerJoin(user, eq(userAccess.userId, user.id));
}

export async function updateUserStatus(
	id: string,
	status: "approved" | "rejected",
	expectedStatus?: "pending" | "approved" | "rejected",
) {
	const [updated] = await db
		.update(userAccess)
		.set({ status, updatedAt: new Date() })
		.where(
			and(
				eq(userAccess.userId, id),
				eq(userAccess.role, "member"),
				expectedStatus ? eq(userAccess.status, expectedStatus) : undefined,
			),
		)
		.returning({ userId: userAccess.userId, status: userAccess.status });
	if (!updated && expectedStatus)
		throw new HTTPException(409, {
			message: "O acesso mudou. Atualize a lista e tente novamente.",
		});
	if (!updated)
		throw new HTTPException(404, { message: "Usuário não encontrado" });
	if (status === "rejected")
		await db.delete(telegramLink).where(eq(telegramLink.userId, id));
	return updated;
}

export async function createTelegramLink(userId: string) {
	if (
		!ENV.TELEGRAM_BOT_USERNAME ||
		!ENV.TELEGRAM_BOT_TOKEN ||
		!ENV.TELEGRAM_WEBHOOK_SECRET
	) {
		throw new HTTPException(503, { message: "Bot não configurado" });
	}
	const [access] = await db
		.select()
		.from(userAccess)
		.where(eq(userAccess.userId, userId))
		.limit(1);
	if (access?.status !== "approved")
		throw new HTTPException(403, { message: "Conta aguardando aprovação" });
	const token =
		crypto.randomUUID().replaceAll("-", "") +
		crypto.randomUUID().replaceAll("-", "");
	const [existing] = await db
		.select({ status: telegramLink.status })
		.from(telegramLink)
		.where(
			and(eq(telegramLink.userId, userId), eq(telegramLink.status, "approved")),
		)
		.limit(1);
	if (existing)
		throw new HTTPException(409, {
			message: "Desvincule o Telegram atual antes de conectar outro",
		});
	await db.delete(telegramLink).where(eq(telegramLink.userId, userId));
	await db.insert(telegramLink).values({
		id: crypto.randomUUID(),
		userId,
		tokenHash: await hashInvitationToken(token),
		expiresAt: new Date(Date.now() + 15 * 60 * 1000),
	});
	return { url: `https://t.me/${ENV.TELEGRAM_BOT_USERNAME}?start=${token}` };
}

export async function receiveTelegramStart(
	token: string,
	telegramUserId: string,
	chatId: string,
	name: string,
	username?: string,
) {
	const hash = await hashInvitationToken(token);
	const [alreadyLinked] = await db
		.select({ id: telegramLink.id })
		.from(telegramLink)
		.where(eq(telegramLink.telegramUserId, telegramUserId))
		.limit(1);
	if (alreadyLinked) return false;
	const [link] = await db
		.update(telegramLink)
		.set({
			telegramUserId,
			chatId,
			telegramName: name,
			telegramUsername: username,
			status: "awaiting_confirmation",
		})
		.where(
			and(
				eq(telegramLink.tokenHash, hash),
				eq(telegramLink.status, "pending"),
				gt(telegramLink.expiresAt, new Date()),
				isNull(telegramLink.telegramUserId),
			),
		)
		.returning({ id: telegramLink.id, status: telegramLink.status });
	return Boolean(link);
}

export async function confirmTelegramLink(userId: string, id: string) {
	const [link] = await db
		.update(telegramLink)
		.set({ status: "confirmed" })
		.where(
			and(
				eq(telegramLink.id, id),
				eq(telegramLink.userId, userId),
				eq(telegramLink.status, "awaiting_confirmation"),
				gt(telegramLink.expiresAt, new Date()),
			),
		)
		.returning({ id: telegramLink.id, status: telegramLink.status });
	if (!link)
		throw new HTTPException(404, {
			message: "Vínculo expirado ou não encontrado",
		});
	return link;
}

export async function getTelegramLink(userId: string) {
	const links = await db
		.select({
			id: telegramLink.id,
			status: telegramLink.status,
			telegramUserId: telegramLink.telegramUserId,
			telegramName: telegramLink.telegramName,
			telegramUsername: telegramLink.telegramUsername,
			expiresAt: telegramLink.expiresAt,
		})
		.from(telegramLink)
		.where(eq(telegramLink.userId, userId))
		.limit(1);
	return links[0] ?? null;
}

export async function listTelegramLinks() {
	return db
		.select({
			id: telegramLink.id,
			userId: user.id,
			email: user.email,
			telegramUserId: telegramLink.telegramUserId,
			telegramName: telegramLink.telegramName,
			telegramUsername: telegramLink.telegramUsername,
			status: telegramLink.status,
		})
		.from(telegramLink)
		.innerJoin(user, eq(telegramLink.userId, user.id));
}

export async function updateTelegramStatus(
	id: string,
	status: "approved" | "rejected",
) {
	const [updated] = await db
		.update(telegramLink)
		.set({ status })
		.where(and(eq(telegramLink.id, id), eq(telegramLink.status, "confirmed")))
		.returning({ id: telegramLink.id, status: telegramLink.status });
	if (!updated)
		throw new HTTPException(404, {
			message: "Vínculo pendente não encontrado",
		});
	return updated;
}

export async function revokeTelegramLink(userId: string) {
	await db.delete(telegramLink).where(eq(telegramLink.userId, userId));
}

export async function getApprovedTelegramOwner(telegramUserId: string) {
	const [link] = await db
		.select({ userId: telegramLink.userId })
		.from(telegramLink)
		.innerJoin(userAccess, eq(telegramLink.userId, userAccess.userId))
		.where(
			and(
				eq(telegramLink.telegramUserId, telegramUserId),
				eq(telegramLink.status, "approved"),
				eq(userAccess.status, "approved"),
			),
		)
		.limit(1);
	return link?.userId;
}

export async function validateInvitation(token: string) {
	const [found] = await db
		.select({ email: invitation.email })
		.from(invitation)
		.where(
			and(
				eq(invitation.tokenHash, await hashInvitationToken(token)),
				gt(invitation.expiresAt, new Date()),
				isNull(invitation.acceptedAt),
			),
		)
		.limit(1);
	// The link already proves who it was sent to; a masked hint tells the
	// invitee which address to use without exposing the whole e-mail.
	return found
		? { valid: true, emailHint: maskEmail(found.email) }
		: { valid: false };
}
