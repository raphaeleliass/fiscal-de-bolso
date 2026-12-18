import { HTTPException } from "hono/http-exception";
import type { WaitlistRepository } from "./waitlist.repository";
import type { WaitlistRemovalConfirmInput } from "./waitlist.schema";
import {
	createRemovalSignature,
	isValidRemovalSignature,
	removalLinkLifetimeMs,
} from "./waitlist-removal-token";

export type WaitlistRemovalOptions = {
	signingSecret: string;
	webOrigin: string;
	sendRemovalLink: (email: string, removalUrl: string) => Promise<void>;
	now?: () => number;
};

const oneHourMs = 60 * 60 * 1000;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export class WaitlistService {
	constructor(
		private readonly repository: WaitlistRepository,
		private readonly removal?: WaitlistRemovalOptions,
	) {}

	async create(email: string) {
		await this.repository.create(normalizeEmail(email));
	}

	// Always resolves the same way whether or not the email is on the list, so
	// the endpoint can't be used to check who signed up.
	async requestRemoval(email: string) {
		const removal = this.requireRemovalOptions();
		const normalizedEmail = normalizeEmail(email);
		if (!(await this.repository.exists(normalizedEmail))) return;
		const now = removal.now?.() ?? Date.now();
		// Rounded down to the hour so repeated requests produce the same e-mail:
		// Resend refuses an idempotency key reused with different content.
		const currentHourStart = Math.floor(now / oneHourMs) * oneHourMs;
		const expiresAt = currentHourStart + removalLinkLifetimeMs;
		const signature = await createRemovalSignature(
			removal.signingSecret,
			normalizedEmail,
			expiresAt,
		);
		const removalUrl = new URL("/lista-de-espera/remover", removal.webOrigin);
		removalUrl.searchParams.set("email", normalizedEmail);
		removalUrl.searchParams.set("expira", String(expiresAt));
		removalUrl.searchParams.set("assinatura", signature);
		await removal.sendRemovalLink(normalizedEmail, removalUrl.toString());
	}

	async confirmRemoval({
		email,
		expiresAt,
		signature,
	}: WaitlistRemovalConfirmInput) {
		const removal = this.requireRemovalOptions();
		const normalizedEmail = normalizeEmail(email);
		const isValid = await isValidRemovalSignature(
			removal.signingSecret,
			normalizedEmail,
			expiresAt,
			signature,
			removal.now?.() ?? Date.now(),
		);
		if (!isValid) {
			throw new HTTPException(400, {
				message: "Link de remoção inválido ou expirado",
			});
		}
		// Deleting an email that is already gone is still a success: the person
		// asked for it to not be on the list, and it isn't.
		await this.repository.remove(normalizedEmail);
	}

	private requireRemovalOptions() {
		if (!this.removal) {
			throw new HTTPException(503, {
				message: "Remoção da lista de espera indisponível",
			});
		}
		return this.removal;
	}
}
