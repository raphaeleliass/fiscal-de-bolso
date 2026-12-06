import assert from "node:assert/strict";
import { test } from "node:test";
import { expenseCategories, voiceExpense } from "./gemini";

test("Gemini só pode devolver categorias permitidas e valores válidos", () => {
	const valid = {
		amountCents: 2850,
		description: "Almoço",
		category: "Alimentação",
	};
	for (const category of expenseCategories) {
		assert.equal(
			voiceExpense.safeParse({ expense: { ...valid, category } }).success,
			true,
		);
	}
	assert.equal(voiceExpense.safeParse({ expense: null }).success, true);
	for (const invalid of [
		{ ...valid, category: "Restaurante" },
		{ ...valid, amountCents: 0 },
		{ ...valid, amountCents: 12.5 },
		{ ...valid, amountCents: 1_000_000_000 },
		{ ...valid, description: " " },
		{ ...valid, date: "ontem" },
	]) {
		assert.equal(voiceExpense.safeParse({ expense: invalid }).success, false);
	}
});
