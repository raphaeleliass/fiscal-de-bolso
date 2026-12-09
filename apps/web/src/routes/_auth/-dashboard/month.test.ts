import assert from "node:assert/strict";
import { test } from "node:test";
import type { Expense } from "./expense";
import {
	expensesInMonth,
	formatMonthYear,
	isMonthKey,
	matchesCategoryFilter,
	monthsWithExpenses,
	shiftMonth,
	totalsByCategory,
} from "./month";

const expense = (
	recordedAt: Date,
	amountCents: number,
	category: string | null = null,
): Expense => ({
	id: recordedAt.toISOString(),
	description: "Café",
	category,
	amountCents,
	recordedAt: recordedAt.toISOString(),
});

test("navega entre meses e valida a chave da URL", () => {
	assert.equal(shiftMonth("2026-01", -1), "2025-12");
	assert.equal(shiftMonth("2026-12", 1), "2027-01");
	assert.equal(formatMonthYear("2026-11"), "Novembro de 2026");
	assert.ok(isMonthKey("2026-11"));
	assert.ok(!isMonthKey("2026-13"));
	assert.ok(!isMonthKey("novembro"));
});

test("separa o mês, lista meses com despesas e soma por categoria", () => {
	const expenses = [
		expense(new Date(2026, 11, 2), 1000, "Mercado"),
		expense(new Date(2026, 11, 3), 3000, "Mercado"),
		expense(new Date(2026, 11, 4), 500),
		expense(new Date(2026, 10, 30), 5000, "Lazer"),
	];
	assert.equal(expensesInMonth(expenses, "2026-12").length, 3);
	assert.deepEqual(monthsWithExpenses(expenses), ["2026-12", "2026-11"]);
	assert.deepEqual(totalsByCategory(expensesInMonth(expenses, "2026-12")), [
		{ category: "Mercado", totalCents: 4000, expenseCount: 2 },
		{ category: null, totalCents: 500, expenseCount: 1 },
	]);
	assert.ok(matchesCategoryFilter(expenses[2], "Sem categoria"));
	assert.ok(!matchesCategoryFilter(expenses[0], "Sem categoria"));
	assert.ok(matchesCategoryFilter(expenses[0], undefined));
});
