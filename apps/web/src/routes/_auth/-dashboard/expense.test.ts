import assert from "node:assert/strict";
import { test } from "node:test";
import {
	combineDateAndTime,
	type Expense,
	groupExpensesByDay,
	parseAmountToCents,
	suggestCategories,
	summarizeMonth,
} from "./expense";

test("lê valores em formatos brasileiros e recusa o que não entende", () => {
	assert.equal(parseAmountToCents("12,50"), 1250);
	assert.equal(parseAmountToCents("12.5"), 1250);
	assert.equal(parseAmountToCents("1.234,56"), 123456);
	assert.equal(parseAmountToCents("R$ 7"), 700);
	assert.equal(parseAmountToCents("0"), 0);
	assert.equal(parseAmountToCents("12,345"), null);
	assert.equal(parseAmountToCents("12,5,0"), null);
	assert.equal(parseAmountToCents("doze"), null);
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

test("lê data e hora dos campos e recusa datas impossíveis", () => {
	assert.deepEqual(
		combineDateAndTime("2026-12-04", "19:45"),
		new Date(2026, 11, 4, 19, 45),
	);
	assert.equal(combineDateAndTime("2026-02-31", "10:00"), null);
	assert.equal(combineDateAndTime("2026-12-04", ""), null);
});

test("sugere as categorias da pessoa por uso e depois as do bot", () => {
	const withCategory = (category: string | null): Expense => ({
		...expenseAt("2026-12-01T10:00:00Z", 100),
		category,
	});
	const suggestions = suggestCategories([
		withCategory("Pets"),
		withCategory("Mercado"),
		withCategory("Pets"),
		withCategory(null),
	]);
	assert.deepEqual(suggestions.slice(0, 3), ["Pets", "Mercado", "Alimentação"]);
	assert.equal(suggestions.filter((name) => name === "Mercado").length, 1);
});
