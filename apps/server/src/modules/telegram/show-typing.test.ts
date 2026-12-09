import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { Context } from "grammy";
import { showTypingWhile } from "./show-typing";

function createFakeContext(sendTyping: () => Promise<unknown>) {
	return { replyWithChatAction: sendTyping } as unknown as Context;
}

test("repete o digitando enquanto o trabalho roda e para ao terminar", async () => {
	mock.timers.enable({ apis: ["setInterval"] });
	try {
		let typingCount = 0;
		const ctx = createFakeContext(async () => {
			typingCount++;
		});
		let finishWork: (result: string) => void = () => {};
		const pendingResult = showTypingWhile(
			ctx,
			() => new Promise<string>((resolve) => (finishWork = resolve)),
		);
		assert.equal(typingCount, 1);
		mock.timers.tick(8_000);
		assert.equal(typingCount, 3);
		finishWork("pronto");
		assert.equal(await pendingResult, "pronto");
		mock.timers.tick(8_000);
		assert.equal(typingCount, 3);
	} finally {
		mock.timers.reset();
	}
});

test("falha ao enviar o digitando não afeta o resultado", async () => {
	const ctx = createFakeContext(() => Promise.reject(new Error("offline")));
	assert.equal(await showTypingWhile(ctx, async () => 42), 42);
});

test("erro do trabalho é repassado", async () => {
	const ctx = createFakeContext(async () => {});
	await assert.rejects(
		showTypingWhile(ctx, () => Promise.reject(new Error("Gemini caiu"))),
		/Gemini caiu/,
	);
});
