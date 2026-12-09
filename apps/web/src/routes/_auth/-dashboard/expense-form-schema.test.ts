import assert from "node:assert/strict";
import { test } from "node:test";
import { localDayKey, localTimeKey } from "./expense";
import { createExpenseFormSchema } from "./expense-form-schema";

const now = new Date();
const today = { dayKey: localDayKey(now), timeKey: localTimeKey(now) };
const validValues = {
	amount: "12,50",
	description: "  Café ",
	category: "Alimentação",
	recordedAt: today,
};

const messagesFor = (values: typeof validValues, starting = today) => {
	const result = createExpenseFormSchema(starting).safeParse(values);
	return result.success
		? []
		: result.error.issues.map(
				({ path, message }) => `${String(path[0])}: ${message}`,
			);
};

test("valid values come out as what the server takes", () => {
	const output = createExpenseFormSchema(today).parse(validValues);
	assert.equal(output.amount, 1250);
	assert.equal(output.description, "Café");
	// Untouched, the date is left for the server to keep.
	assert.equal(output.recordedAt, undefined);
});

test("each field explains what is wrong", () => {
	assert.deepEqual(
		messagesFor({ ...validValues, amount: "", description: " " }),
		[
			"amount: Informe o valor, como 12,50.",
			"description: Informe uma descrição, como Café ou Mercado.",
		],
	);
	assert.deepEqual(messagesFor({ ...validValues, amount: "12,5,0" }), [
		"amount: Não entendi esse valor. Use o formato 12,50 ou 1.234,56.",
	]);
	assert.deepEqual(messagesFor({ ...validValues, amount: "0,00" }), [
		"amount: Informe um valor maior que zero.",
	]);
});

test("a future date is refused only when it was edited", () => {
	const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
	const future = {
		dayKey: localDayKey(tomorrow),
		timeKey: localTimeKey(tomorrow),
	};
	assert.deepEqual(messagesFor({ ...validValues, recordedAt: future }), [
		"recordedAt: A data não pode estar no futuro.",
	]);
	// An entry saved with a clock that ran ahead can still be fixed.
	assert.deepEqual(
		messagesFor({ ...validValues, recordedAt: future }, future),
		[],
	);
});

test("an edited date comes out as an ISO timestamp", () => {
	const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
	const output = createExpenseFormSchema(today).parse({
		...validValues,
		recordedAt: { dayKey: localDayKey(yesterday), timeKey: "09:30" },
	});
	assert.match(output.recordedAt ?? "", /^\d{4}-\d{2}-\d{2}T/);
});
