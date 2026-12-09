import assert from "node:assert/strict";
import { test } from "node:test";
import { expenseCategories } from "../expenses/gemini";
import {
	buildCategoryKeyboard,
	buildDraftKeyboard,
	findCategoryByIndex,
} from "./expense-draft-message";

// Bot ID, a large private chat ID and a large message ID: the longest draft ID
// the bot creates in practice.
const longestDraftId = "9999999999:9999999999999:9999999999";

test("botões do rascunho cabem no limite de 64 bytes do Telegram", () => {
	const buttons = [
		...buildDraftKeyboard(longestDraftId).inline_keyboard.flat(),
		...buildCategoryKeyboard(longestDraftId).inline_keyboard.flat(),
	];
	for (const button of buttons) {
		assert.ok("callback_data" in button);
		assert.ok(Buffer.byteLength(button.callback_data) <= 64);
	}
});

test("seletor oferece todas as categorias e recupera cada uma pelo índice", () => {
	const categoryButtons = buildCategoryKeyboard(longestDraftId)
		.inline_keyboard.flat()
		.filter((button) => button.text !== "Voltar");
	assert.deepEqual(
		categoryButtons.map((button) => button.text),
		[...expenseCategories],
	);
	expenseCategories.forEach((category, categoryIndex) => {
		assert.equal(findCategoryByIndex(categoryIndex), category);
	});
	assert.equal(findCategoryByIndex(expenseCategories.length), null);
});
