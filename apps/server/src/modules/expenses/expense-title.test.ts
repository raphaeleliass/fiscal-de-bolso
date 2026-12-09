import assert from "node:assert/strict";
import { test } from "node:test";
import { tidyExpenseTitle } from "./expense-title";

test("transforma a fala em um título de extrato", () => {
	const cases: [string, string][] = [
		["reais de um maço de cigarro que comprei", "Maço de cigarro"],
		[
			"reais na conveniência do posto de gasolina",
			"Conveniência do posto de gasolina",
		],
		["Gastos no mercado", "Mercado"],
		["gastei com remédio.", "Remédio"],
		["conto de pão", "Pão"],
		["lanche", "Lanche"],
		["café", "Café"],
		["Café da manhã", "Café da manhã"],
		["iFood", "iFood"],
		["Uber para o trabalho", "Uber para o trabalho"],
		["  almoço   no   restaurante ", "Almoço no restaurante"],
	];
	for (const [spoken, expected] of cases)
		assert.equal(tidyExpenseTitle(spoken), expected, spoken);
});

test("não apaga a descrição inteira", () => {
	assert.equal(tidyExpenseTitle("reais"), "Reais");
	assert.equal(tidyExpenseTitle("de"), "De");
});
