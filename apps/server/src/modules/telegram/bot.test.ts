import assert from "node:assert/strict";
import { test } from "node:test";
import { telegramLink, userAccess } from "@fiscal-de-bolso/db/schema/access";
import { user } from "@fiscal-de-bolso/db/schema/auth";
import { expense, expenseDraft } from "@fiscal-de-bolso/db/schema/expense";
import { eq } from "drizzle-orm";
import { db } from "../../services";
import { bot } from "./bot";

assert.ok(bot);
const telegramBot = bot;
telegramBot.botInfo = {
	id: 1,
	is_bot: true,
	first_name: "Bot",
	username: "test_bot",
} as typeof telegramBot.botInfo;

const editedMessages: string[] = [];
let replies = 0;
let isAnswerFailing = false;
telegramBot.api.config.use(async (_previous, method, payload) => {
	if (method === "editMessageText")
		editedMessages.push((payload as { text: string }).text);
	if (method === "sendMessage") replies++;
	if (method === "answerCallbackQuery" && isAnswerFailing)
		throw new Error("query is too old");
	return { ok: true, result: true } as never;
});

const userId = crypto.randomUUID();
await db.insert(user).values({ id: userId, name: "Ana", email: "ana@x.test" });
await db.insert(userAccess).values({ userId, status: "approved" });
await db.insert(telegramLink).values({
	id: crypto.randomUUID(),
	userId,
	tokenHash: "hash",
	telegramUserId: "42",
	status: "approved",
	expiresAt: new Date(),
});

async function createDraft(id: string) {
	await db.insert(expenseDraft).values({
		id,
		userId,
		description: "Café",
		category: "Alimentação",
		amountCents: 1250,
		recordedAt: new Date(),
		expiresAt: new Date(Date.now() + 60_000),
	});
}

let updateId = 0;
function press(data: string) {
	const from = { id: 42, is_bot: false, first_name: "Ana" };
	return telegramBot.handleUpdate({
		update_id: ++updateId,
		callback_query: {
			id: String(updateId),
			from,
			chat_instance: "1",
			data,
			message: {
				message_id: 1,
				date: 1,
				chat: { id: 42, type: "private", first_name: "Ana" },
				text: "rascunho",
			},
		},
	});
}

test("confirmar duas vezes salva uma despesa e repete o sucesso", async () => {
	await createDraft("1:42:1");
	await press("expense:save:1:42:1");
	await press("expense:save:1:42:1");
	assert.deepEqual(editedMessages.splice(0), [
		"Despesa registrada no Fiscal de Bolso.",
		"Despesa registrada no Fiscal de Bolso.",
	]);
	assert.equal((await db.select().from(expense)).length, 1);
});

test("confirmar um rascunho que não existe avisa que expirou", async () => {
	await press("expense:save:1:42:999");
	assert.deepEqual(editedMessages.splice(0), [
		"Lançamento expirado ou já resolvido.",
	]);
});

test("cancelar uma despesa já salva não a apaga nem diz que expirou", async () => {
	await press("expense:cancel:1:42:1");
	assert.deepEqual(editedMessages.splice(0), [
		"Despesa registrada no Fiscal de Bolso.",
	]);
	assert.equal((await db.select().from(expense)).length, 1);
});

test("falha ao responder o botão não faz o Telegram reenviar o clique", async () => {
	await createDraft("1:42:2");
	isAnswerFailing = true;
	await press("expense:save:1:42:2");
	isAnswerFailing = false;
	assert.deepEqual(editedMessages.splice(0), [
		"Despesa registrada no Fiscal de Bolso.",
	]);
	assert.equal(
		(await db.select().from(expense).where(eq(expense.id, "1:42:2"))).length,
		1,
	);
});

test("mensagens de um remetente desconhecido não geram respostas ilimitadas", async () => {
	const before = replies;
	const from = { id: 99, is_bot: false, first_name: "Teste" };
	for (let i = 0; i < 31; i++) {
		await telegramBot.handleUpdate({
			update_id: ++updateId,
			message: {
				message_id: updateId,
				date: Math.floor(Date.now() / 1000),
				from,
				chat: { id: 99, type: "private", first_name: "Teste" },
				text: "12 Café",
			},
		});
	}
	assert.equal(replies - before, 30);
});
