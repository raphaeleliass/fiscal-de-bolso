import { z } from "zod";

/** An e-mail field: says "required" before it says "invalid". */
export function emailField({
	missingMessage = "Informe seu e-mail.",
	invalidMessage = "Informe um e-mail válido.",
}: {
	missingMessage?: string;
	invalidMessage?: string;
} = {}) {
	return z
		.string()
		.trim()
		.min(1, missingMessage)
		.max(254, "Use um e-mail de até 254 caracteres.")
		.pipe(z.email(invalidMessage));
}

/** Better Auth requires at least 8 characters. */
export function passwordField(tooShortMessage: string) {
	return z.string().min(8, tooShortMessage).max(128, "Use até 128 caracteres.");
}
