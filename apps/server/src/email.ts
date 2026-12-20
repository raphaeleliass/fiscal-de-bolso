import { ENV } from "./env.server";

export async function sendEmail(
	to: string,
	subject: string,
	text: string,
	idempotencyKey?: string,
	html?: string,
) {
	if (!ENV.RESEND_API_KEY || !ENV.EMAIL_FROM) {
		throw new Error("Envio de e-mail não configurado");
	}
	const response = await fetch("https://api.resend.com/emails", {
		method: "POST",
		signal: AbortSignal.timeout(10_000),
		headers: {
			Authorization: `Bearer ${ENV.RESEND_API_KEY}`,
			"Content-Type": "application/json",
			...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
		},
		body: JSON.stringify({
			from: ENV.EMAIL_FROM,
			to: [to],
			subject,
			text,
			html,
		}),
	});
	if (!response.ok) {
		console.error("Resend rejeitou o envio de e-mail", response.status);
		throw new Error(`Resend retornou ${response.status}`);
	}
	console.info("Resend aceitou o envio de e-mail");
}
