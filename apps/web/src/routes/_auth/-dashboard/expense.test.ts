import assert from "node:assert/strict";
import { test } from "node:test";
import {
	type Expense,
	groupExpensesByDay,
	parseAmountToCents,
	summarizeMonth,
} from "./expense";

test("lê valores em formatos brasileiros e recusa o que não entende", () => {
	assert.equal(parseAmountToCents("12,50"), 1250);
	assert.equal(parseAmountToCents("12.5"), 1250);
	assert.equal(parseAmountToCents("1.234,56"), 123456);
	assert.equal(parseAmountToCents("R$ 7"), 700);
	assert.equal(parseAmountToCents("0"), 0);
	assert.equal(parseAmountToCents("12,345"), 0);
	assert.equal(parseAmountToCents("doze"), 0);
});

const expenseAt = (isoDate: string, amountCents: number): Expense => ({
	id: isoDate,
	description: "Café",
	category: null,
	amountCents,
	recordedAt: isoDate,
});

test("agrupa por dia local com subtotal e rótulos Hoje/Ontem", () => {
	const today = new Date(2026, 11, 6, 20, 0);
	const days = groupExpensesByDay(
		[
			expenseAt(new Date(2026, 11, 6, 18, 5).toISOString(), 530),
			expenseAt(new Date(2026, 11, 6, 8, 14).toISOString(), 1250),
			expenseAt(new Date(2026, 11, 5, 12, 41).toISOString(), 3200),
			expenseAt(new Date(2026, 11, 1, 9, 0).toISOString(), 100),
		],
		today,
	);
	assert.deepEqual(
		days.map(({ label, totalCents, expenses }) => [
			label,
			totalCents,
			expenses.length,
		]),
		[
			["Hoje", 1780, 2],
			["Ontem", 3200, 1],
			[days[2]?.label, 100, 1],
		],
	);
	assert.notEqual(days[2]?.label, "Hoje");
});

test("soma só o mês corrente", () => {
	const today = new Date(2026, 11, 6);
	const summary = summarizeMonth(
		[
			expenseAt(new Date(2026, 11, 2).toISOString(), 1000),
			expenseAt(new Date(2026, 10, 30).toISOString(), 5000),
		],
		today,
	);
	assert.equal(summary.totalCents, 1000);
	assert.equal(summary.expenseCount, 1);
	assert.equal(summary.monthName, "dezembro");
});
