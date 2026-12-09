/** What Better Auth's client hands back when a request fails. */
export type AuthFailure = { status?: number; code?: string } | null | undefined;

export const connectionErrorMessage =
	"Não foi possível falar com o servidor. Confira sua internet e tente novamente.";
const serverErrorMessage =
	"O servidor não respondeu como esperado. Tente novamente em alguns instantes.";
const rateLimitMessage =
	"Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.";

/**
 * Messages shared by every auth request: the network or the server failed,
 * or there were too many attempts. Returns undefined when the failure is
 * about what the person typed, so each form can word that case itself.
 */
export function describeRequestFailure(failure: AuthFailure) {
	if (!failure?.status) return connectionErrorMessage;
	if (failure.status === 429) return rateLimitMessage;
	if (failure.status >= 500) return serverErrorMessage;
	return undefined;
}

export function describeSignInFailure(failure: AuthFailure) {
	const requestMessage = describeRequestFailure(failure);
	if (requestMessage) return requestMessage;
	if (failure?.status === 401 || failure?.code === "INVALID_EMAIL_OR_PASSWORD")
		return "E-mail ou senha incorretos. Confira os dois e tente de novo, ou use “Esqueci minha senha”.";
	return "Não foi possível entrar agora. Tente novamente.";
}

export type SignUpFailureKind =
	| "wrong-email"
	| "invite-unavailable"
	| "existing-account"
	| "other";

export function classifySignUpFailure(
	failure: AuthFailure,
	isInviteStillValid: boolean | undefined,
): SignUpFailureKind {
	if (failure?.code?.startsWith("USER_ALREADY_EXISTS"))
		return "existing-account";
	// The server answers 403 both for an e-mail that isn't the invited one and
	// for an invite that expired or was used; a fresh check tells them apart.
	if (failure?.status === 403)
		return isInviteStillValid ? "wrong-email" : "invite-unavailable";
	return "other";
}

export function describeSignUpFailure(
	failure: AuthFailure,
	kind: SignUpFailureKind,
	emailHint?: string,
) {
	const requestMessage = describeRequestFailure(failure);
	if (requestMessage) return requestMessage;
	switch (kind) {
		case "wrong-email":
			return emailHint
				? `Este não é o e-mail do convite. Use o endereço que recebeu o convite (${emailHint}).`
				: "Este não é o e-mail do convite. Use o endereço que recebeu o convite.";
		case "invite-unavailable":
			return "Este convite expirou ou já foi usado. Peça um novo a quem convidou você.";
		case "existing-account":
			return "Já existe uma conta com este e-mail.";
		default:
			return "Não foi possível criar a conta agora. Tente novamente.";
	}
}
