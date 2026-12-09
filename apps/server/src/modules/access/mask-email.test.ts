import assert from "node:assert/strict";
import { test } from "node:test";
import { maskEmail } from "./mask-email";

test("mantém a primeira letra e o domínio do e-mail", () => {
	assert.equal(maskEmail("raphael@gmail.com"), "r•••@gmail.com");
});

test("esconde um e-mail de uma letra só pelo domínio", () => {
	assert.equal(maskEmail("a@exemplo.com.br"), "a•••@exemplo.com.br");
});

test("não expõe nada de um valor que não é e-mail", () => {
	assert.equal(maskEmail("sem-arroba"), "•••");
	assert.equal(maskEmail("@dominio.com"), "•••");
});
