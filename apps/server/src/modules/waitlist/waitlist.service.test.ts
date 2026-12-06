import assert from "node:assert/strict";
import { test } from "node:test";
import type { WaitlistRepository } from "./waitlist.repository";
import { WaitlistService } from "./waitlist.service";

test("normaliza o email antes de persistir", async () => {
	let saved = "";
	const repository = {
		create: async (email: string) => {
			saved = email;
		},
	} as WaitlistRepository;
	await new WaitlistService(repository).create("  Pessoa@Exemplo.COM  ");
	assert.equal(saved, "pessoa@exemplo.com");
});
