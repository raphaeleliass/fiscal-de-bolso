import assert from "node:assert/strict";
import { test } from "node:test";
import { matchKnownCategory } from "./expense-category";

const known = ["Alimentação", "Contas e serviços", "Pets"];

test("reaproveita a grafia de uma categoria já conhecida", () => {
	assert.equal(matchKnownCategory("alimentacao", known), "Alimentação");
	assert.equal(matchKnownCategory("  ALIMENTAÇÃO ", known), "Alimentação");
	assert.equal(
		matchKnownCategory("contas  e servicos", known),
		"Contas e serviços",
	);
	assert.equal(matchKnownCategory("pets", known), "Pets");
});

test("mantém uma categoria nova e trata vazio como sem categoria", () => {
	assert.equal(matchKnownCategory("Viagem  2027", known), "Viagem 2027");
	assert.equal(matchKnownCategory("   ", known), null);
	assert.equal(matchKnownCategory("sem categoria", known), null);
});
