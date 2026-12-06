import assert from "node:assert/strict";
import { test } from "node:test";
import { parseExpense } from "./parse-expense";

test("converte despesas em centavos inteiros", () => {
	assert.deepEqual(parseExpense("12,05 Café"), {
		amountCents: 1205,
		description: "Café",
	});
	assert.deepEqual(parseExpense("2.5 Pão"), {
		amountCents: 250,
		description: "Pão",
	});
	for (const input of ["0 Café", "-2 Café", "2,555 Café", "12,50", "12 "]) {
		assert.equal(parseExpense(input), null);
	}
});
