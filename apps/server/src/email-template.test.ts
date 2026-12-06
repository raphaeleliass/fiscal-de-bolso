import assert from "node:assert/strict";
import { test } from "node:test";
import { emailTemplate } from "./email-template";

test("template preserva o link e escapa conteúdo HTML", () => {
	const html = emailTemplate({
		eyebrow: "CONVITE",
		title: "Seu convite chegou.",
		message: "Abra seu convite",
		button: "Criar minha conta",
		url: 'https://example.com/login?invite=a&next=1"<',
		note: "Expira em 48 horas",
	});
	assert.match(
		html,
		/href="https:\/\/example\.com\/login\?invite=a&amp;next=1&quot;&lt;"/,
	);
	assert.match(html, /Criar minha conta/);
	assert.doesNotMatch(html, /href="[^"]*"</);
});
