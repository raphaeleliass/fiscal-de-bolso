import assert from "node:assert/strict";
import { test } from "node:test";
import {
	combineDateAndTime,
	createSearchMatcher,
	type Expense,
	groupExpensesByDay,
	parseAmountToCents,
	suggestCategories,
	suggestCategoriesFor,
	upsertExpense,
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

test("lê data e hora dos campos e recusa datas impossíveis", () => {
	assert.deepEqual(
		combineDateAndTime("2026-12-04", "19:45"),
		new Date(2026, 11, 4, 19, 45),
	);
	assert.equal(combineDateAndTime("2026-02-31", "10:00"), null);
	assert.equal(combineDateAndTime("2026-12-04", ""), null);
	assert.equal(combineDateAndTime("2026-13-04", "10:00"), null);
	assert.equal(combineDateAndTime("2026-12-04", "12:60"), null);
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

test("busca sem depender de acentos, maiúsculas ou formato do valor", () => {
	const coffee: Expense = {
		id: "a".repeat(32),
		description: "Café da manhã",
		category: "Alimentação",
		amountCents: 1250,
		recordedAt: "2026-12-01T11:00:00.000Z",
	};
	const uncategorized: Expense = {
		...coffee,
		category: null,
		amountCents: 99000,
	};
	const matches = (query: string, expense = coffee) =>
		createSearchMatcher(query)(expense);

	assert.ok(matches("cafe"));
	assert.ok(matches("  CAFÉ   DA "));
	assert.ok(matches("alimentacao"));
	assert.ok(matches("sem categoria", uncategorized));
	assert.ok(matches("12,50"));
	assert.ok(matches("12.5"));
	assert.ok(matches("R$ 12,50"));
	assert.ok(matches("12"));
	assert.ok(
		matches("990", uncategorized),
		"a prefix of the amount still finds it",
	);
	assert.ok(matches("990,00", uncategorized));
	assert.ok(matches(""));
	assert.ok(!matches("mercado"));
	assert.ok(!matches("12,51"));
	const largerAmount: Expense = {
		...coffee,
		description: "Bar",
		amountCents: 11250,
	};
	assert.ok(!matches("12,5", largerAmount), "no match inside another amount");
	assert.ok(!matches("12", largerAmount));
	assert.ok(matches("112", largerAmount));
	assert.ok(matches("1.234,56", { ...coffee, amountCents: 123456 }));
});

test("sugere primeiro a categoria de despesas parecidas", () => {
	const entry = (description: string, category: string | null): Expense => ({
		id: description,
		description,
		category,
		amountCents: 100,
		recordedAt: "2026-12-01T11:00:00.000Z",
	});
	const history = [
		entry("Uber trabalho", "Transporte"),
		entry("uber volta", "Transporte"),
		entry("Mercado", "Alimentação"),
	];
	const general = ["Alimentação", "Lazer", "Transporte"];
	assert.deepEqual(
		suggestCategoriesFor(entry("Úber pra casa", null), history, general),
		["Transporte", "Alimentação", "Lazer"],
	);
	assert.deepEqual(
		suggestCategoriesFor(entry("Cinema", null), history, general),
		general,
	);
});

test("mantém a ordem cronológica ao salvar uma despesa retroativa ou alterar a data", () => {
	const recent = expenseAt("2026-12-20T10:00:00Z", 100);
	const middle = expenseAt("2026-12-15T10:00:00Z", 200);
	const older = expenseAt("2026-12-01T10:00:00Z", 300);
	assert.deepEqual(upsertExpense([recent, older], middle), [
		recent,
		middle,
		older,
	]);
	const moved = { ...recent, recordedAt: "2026-11-01T10:00:00Z" };
	assert.deepEqual(upsertExpense([recent, middle, older], moved), [
		middle,
		older,
		moved,
	]);
});
