import type { Context } from "hono";
import type { WaitlistRemovalConfirmInput } from "./waitlist.schema";
import type { WaitlistService } from "./waitlist.service";

export class WaitlistController {
	constructor(private readonly service: WaitlistService) {}

	async create(email: string, c: Context) {
		await this.service.create(email);
		return c.json({ ok: true });
	}

	async requestRemoval(email: string, c: Context) {
		await this.service.requestRemoval(email);
		return c.json({ ok: true });
	}

	async confirmRemoval(input: WaitlistRemovalConfirmInput, c: Context) {
		await this.service.confirmRemoval(input);
		return c.json({ ok: true });
	}
}
