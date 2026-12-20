import { createAuth, hashInvitationToken } from "@fiscal-de-bolso/auth";
import { createDb } from "@fiscal-de-bolso/db";

import { sendEmail } from "./email";
import { emailTemplate } from "./email-template";
import { ENV } from "./env.server";
import { isWithinLimit } from "./request-limit";
import { runInBackground } from "./run-in-background";

export const db = createDb(ENV);
export const auth = createAuth(ENV, db, (email, url) =>
	// Waiting for the e-mail would make existing accounts answer slower than
	// unknown ones, revealing which e-mails have an account.
	runInBackground(sendPasswordReset(email, url)),
);

async function sendPasswordReset(email: string, url: string) {
	const address = await hashInvitationToken(email.trim().toLowerCase());
	if (!(await isWithinLimit(`password-reset:${address}`, 3, 60 * 60_000)))
		return;
	if (!(await isWithinLimit("password-reset:global", 50, 24 * 60 * 60_000)))
		return;
	await sendEmail(
		email,
		"Redefina sua senha no Fiscal de Bolso",
		`Você solicitou a redefinição da sua senha. Abra este link em até 1 hora: ${url}\n\nSe não foi você, ignore este e-mail.`,
		undefined,
		emailTemplate({
			eyebrow: "SEGURANÇA",
			title: "Redefina sua senha.",
			message:
				"Recebemos uma solicitação para redefinir a senha da sua conta no Fiscal de Bolso.",
			button: "Redefinir senha",
			url,
			note: "Este link expira em 1 hora. Se você não solicitou a redefinição, pode ignorar este e-mail.",
		}),
	);
}
