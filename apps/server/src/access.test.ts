import assert from "node:assert/strict";
import { test } from "node:test";
import app from "./app";

test("cadastro sem convite é bloqueado na API", async () => {
	const response = await app.request("/api/auth/sign-up/email", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			name: "Teste",
			email: "teste@example.com",
			password: "senha-segura-123",
		}),
	});
	assert.equal(response.status, 403);
});

test("rotas administrativas exigem sessão e origem permitida", async () => {
	assert.equal((await app.request("/api/admin/users")).status, 401);
	assert.equal(
		(
			await app.request("/api/admin/invitations", {
				method: "POST",
				headers: {
					Origin: "https://invalid.example",
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ email: "teste@example.com" }),
			})
		).status,
		403,
	);
});

test("redefinição de senha não revela se o e-mail existe", async () => {
	const response = await app.request("/api/auth/request-password-reset", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			email: "nao-existe@example.com",
			redirectTo: "http://localhost:3001/reset-password",
		}),
	});
	assert.equal(response.status, 200);
	assert.equal(((await response.json()) as { status: boolean }).status, true);
});

test("redefinição rejeita token inválido", async () => {
	const response = await app.request("/api/auth/reset-password", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			token: "token-invalido",
			newPassword: "nova-senha-segura-123",
		}),
	});
	assert.notEqual(response.status, 200);
});

test("lista de espera e despesas exigem sessão", async () => {
	for (const path of ["/api/admin/waitlist", "/api/expenses"]) {
		assert.equal((await app.request(path)).status, 401);
	}
	const response = await app.request("/api/expenses/1", {
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ description: "Café", category: "Alimentação" }),
	});
	assert.equal(response.status, 401);
});

test("criação e exclusão de despesas exigem sessão e origem permitida", async () => {
	const payload = {
		id: "1836227e2dc84e03a9c2f6ee69d2cddb",
		description: "Café",
		category: "Alimentação",
		amountCents: 1250,
	};
	const create = (origin?: string, amountCents = payload.amountCents) =>
		app.request("/api/expenses", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...(origin ? { Origin: origin } : {}),
			},
			body: JSON.stringify({ ...payload, amountCents }),
		});
	assert.equal((await create()).status, 401);
	assert.equal((await create(undefined, 12.5)).status, 400);
	const createAt = (recordedAt: string) =>
		app.request("/api/expenses", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ ...payload, recordedAt }),
		});
	const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
	assert.equal((await createAt(tomorrow)).status, 400);
	assert.equal((await createAt("1999-12-31T23:00:00Z")).status, 400);
	assert.equal((await createAt("ontem")).status, 400);
	assert.equal((await createAt(new Date().toISOString())).status, 401);
	assert.equal((await create("https://invalid.example")).status, 403);
	assert.equal(
		(await app.request("/api/expenses/123:456:789", { method: "DELETE" }))
			.status,
		401,
	);
	assert.equal(
		(
			await app.request("/api/expenses/123:456:789", {
				method: "DELETE",
				headers: { Origin: "https://invalid.example" },
			})
		).status,
		403,
	);
});
