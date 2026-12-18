import assert from "node:assert/strict";
import { test } from "node:test";
import type { WaitlistRepository } from "./waitlist.repository";
import { WaitlistService } from "./waitlist.service";
import {
	createRemovalSignature,
	isValidRemovalSignature,
	removalLinkLifetimeMs,
} from "./waitlist-removal-token";

const signingSecret = "a".repeat(32);
const fixedNow = 1_800_000_000_000;

function createRepository(initialEmails: string[]) {
	const emails = new Set(initialEmails);
	return {
		emails,
		repository: {
			exists: async (email: string) => emails.has(email),
			remove: async (email: string) => {
				emails.delete(email);
			},
		} as WaitlistRepository,
	};
}

test("aceita a assinatura gerada e recusa e-mail trocado ou link vencido", async () => {
	const expiresAt = fixedNow + 1000;
	const signature = await createRemovalSignature(
		signingSecret,
		"pessoa@exemplo.com",
		expiresAt,
	);
	assert.equal(
		await isValidRemovalSignature(
			signingSecret,
			"pessoa@exemplo.com",
			expiresAt,
			signature,
			fixedNow,
		),
		true,
	);
	assert.equal(
		await isValidRemovalSignature(
			signingSecret,
			"outra@exemplo.com",
			expiresAt,
			signature,
			fixedNow,
		),
		false,
	);
	assert.equal(
		await isValidRemovalSignature(
			signingSecret,
			"pessoa@exemplo.com",
			expiresAt,
			signature,
			expiresAt,
		),
		false,
	);
});

test("envia link de remoção só para e-mails na lista", async () => {
	const { repository } = createRepository(["pessoa@exemplo.com"]);
	const sentLinks: Array<{ email: string; removalUrl: string }> = [];
	const service = new WaitlistService(repository, {
		signingSecret,
		webOrigin: "https://fiscal.exemplo.com",
		sendRemovalLink: async (email, removalUrl) => {
			sentLinks.push({ email, removalUrl });
		},
		now: () => fixedNow,
	});

	await service.requestRemoval("  Pessoa@Exemplo.com ");
	await service.requestRemoval("ninguem@exemplo.com");

	assert.equal(sentLinks.length, 1);
	const removalUrl = new URL(sentLinks[0]?.removalUrl ?? "");
	assert.equal(removalUrl.pathname, "/lista-de-espera/remover");
	assert.equal(removalUrl.searchParams.get("email"), "pessoa@exemplo.com");
	assert.equal(
		removalUrl.searchParams.get("expira"),
		String(fixedNow + removalLinkLifetimeMs),
	);
});

test("remove o e-mail com link válido e recusa assinatura falsa", async () => {
	const { repository, emails } = createRepository(["pessoa@exemplo.com"]);
	const service = new WaitlistService(repository, {
		signingSecret,
		webOrigin: "https://fiscal.exemplo.com",
		sendRemovalLink: async () => {},
		now: () => fixedNow,
	});
	const expiresAt = fixedNow + removalLinkLifetimeMs;

	await assert.rejects(
		service.confirmRemoval({
			email: "pessoa@exemplo.com",
			expiresAt,
			signature: "assinatura-falsa",
		}),
		/inválido ou expirado/,
	);
	assert.equal(emails.has("pessoa@exemplo.com"), true);

	const signature = await createRemovalSignature(
		signingSecret,
		"pessoa@exemplo.com",
		expiresAt,
	);
	await service.confirmRemoval({
		email: "pessoa@exemplo.com",
		expiresAt,
		signature,
	});
	assert.equal(emails.has("pessoa@exemplo.com"), false);
});

test("pedidos na mesma hora geram o mesmo link", async () => {
	const { repository } = createRepository(["pessoa@exemplo.com"]);
	const removalUrls: string[] = [];
	let currentTime = fixedNow;
	const service = new WaitlistService(repository, {
		signingSecret,
		webOrigin: "https://fiscal.exemplo.com",
		sendRemovalLink: async (_email, removalUrl) => {
			removalUrls.push(removalUrl);
		},
		now: () => currentTime,
	});
	await service.requestRemoval("pessoa@exemplo.com");
	currentTime += 59 * 60 * 1000;
	await service.requestRemoval("pessoa@exemplo.com");
	assert.equal(removalUrls.length, 2);
	assert.equal(removalUrls[0], removalUrls[1]);
});
