import assert from "node:assert/strict";
import { test } from "node:test";
import { hashInvitationToken } from "@fiscal-de-bolso/auth";
import {
	invitation,
	telegramLink,
	userAccess,
} from "@fiscal-de-bolso/db/schema/access";
import { rateLimit, user } from "@fiscal-de-bolso/db/schema/auth";
import { expense } from "@fiscal-de-bolso/db/schema/expense";
import { eq, sql } from "drizzle-orm";
import app from "./app";
import { db } from "./services";
import { testState } from "./testing/test-state";

const post = async (path: string, body: unknown, headers = {}) =>
	app.request(path, {
		method: "POST",
		headers: { "Content-Type": "application/json", ...headers },
		body: JSON.stringify(body),
	});

async function signUp(email: string) {
	const token = crypto.randomUUID();
	await db.insert(invitation).values({
		id: crypto.randomUUID(),
		email,
		tokenHash: await hashInvitationToken(token),
		expiresAt: new Date(Date.now() + 60_000),
	});
	return post(
		"/api/auth/sign-up/email",
		{ name: "Ana", email, password: "senha-segura-123" },
		{ "x-invitation-token": token },
	);
}

function sessionCookie(response: Response) {
	return response.headers
		.getSetCookie()
		.map((cookie) => cookie.split(";")[0])
		.join("; ");
}

async function silenceErrors<T>(work: () => Promise<T>) {
	const originalError = console.error;
	console.error = () => {};
	try {
		return await work();
	} finally {
		console.error = originalError;
	}
}

const member = await signUp("membro@x.test");
const memberCookie = sessionCookie(member);

test("cadastro por convite cria o acesso pendente", async () => {
	assert.equal(member.status, 200);
	const response = await app.request("/api/access/me", {
		headers: { Cookie: memberCookie },
	});
	const account = (await response.json()) as { access: { status: string } };
	assert.equal(account.access.status, "pending");
});

test("conta pendente não lê despesas; aprovada lê só as colunas usadas", async () => {
	const read = () =>
		app.request("/api/expenses", { headers: { Cookie: memberCookie } });
	assert.equal((await read()).status, 403);
	await db.update(userAccess).set({ status: "approved" });
	const created = await post(
		"/api/expenses",
		{
			id: "1836227e2dc84e03a9c2f6ee69d2cddb",
			description: "Café",
			category: "",
			amountCents: 1250,
		},
		{ Cookie: memberCookie },
	);
	assert.equal(created.status, 201);
	const columns = [
		"amountCents",
		"category",
		"description",
		"id",
		"recordedAt",
	];
	assert.deepEqual(
		Object.keys((await created.json()) as object).sort(),
		columns,
	);
	const [listed] = (await (await read()).json()) as object[];
	assert.deepEqual(Object.keys(listed ?? {}).sort(), columns);
});

test("middleware valida a sessão antes da operação e valida os dados autenticados", async () => {
	const payload = {
		id: "1836227e2dc84e03a9c2f6ee69d2cddb",
		description: "Café",
		category: "",
		amountCents: 1250,
	};
	for (const invalid of [
		{ amountCents: 12.5 },
		{ recordedAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() },
		{ recordedAt: "1999-12-31T23:00:00Z" },
		{ recordedAt: "ontem" },
	]) {
		assert.equal(
			(
				await post(
					"/api/expenses",
					{ ...payload, ...invalid },
					{ Cookie: memberCookie },
				)
			).status,
			400,
		);
	}
	// A forged identity header or an invalid session cookie does not authenticate a request.
	const denied = await app.request("/api/expenses", {
		headers: {
			Cookie: "better-auth.session_token=invalid",
			"X-User-Id": "admin",
		},
	});
	assert.equal(denied.status, 401);
	assert.equal(
		(
			await app.request("/api/admin/users", {
				headers: { Cookie: memberCookie },
			})
		).status,
		403,
	);
});

test("sessão e usuário são lidos numa só consulta", async () => {
	testState.queryCount = 0;
	await app.request("/api/expenses", { headers: { Cookie: memberCookie } });
	// Session with user, the abuse counter, access, and the expenses themselves.
	assert.equal(testState.queryCount, 4);
});

test("limita a página de despesas e protege despesas de outra conta", async () => {
	const other = await signUp("outro@x.test");
	assert.equal(other.status, 200);
	const cookie = sessionCookie(other);
	const [owner] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, "outro@x.test"));
	assert.ok(owner);
	await db
		.update(userAccess)
		.set({ status: "approved" })
		.where(eq(userAccess.userId, owner.id));
	const rows = Array.from({ length: 251 }, () => ({
		id: crypto.randomUUID(),
		userId: owner.id,
		description: "Teste",
		category: null,
		amountCents: 100,
		recordedAt: new Date(),
	}));
	await db.insert(expense).values(rows);
	try {
		const read = (offset: number) =>
			app.request(`/api/expenses?offset=${offset}`, {
				headers: { Cookie: cookie },
			});
		assert.equal(((await (await read(0)).json()) as unknown[]).length, 250);
		assert.equal(((await (await read(250)).json()) as unknown[]).length, 1);
		const id = rows[0]!.id;
		assert.equal(
			(
				await app.request(`/api/expenses/${id}`, {
					method: "PATCH",
					headers: { Cookie: memberCookie, "Content-Type": "application/json" },
					body: JSON.stringify({ description: "Ataque", category: "" }),
				})
			).status,
			404,
		);
		await app.request(`/api/expenses/${id}`, {
			method: "DELETE",
			headers: { Cookie: memberCookie },
		});
		assert.equal(
			(await db.select().from(expense).where(eq(expense.id, id)))[0]
				?.description,
			"Teste",
		);
	} finally {
		await db.delete(user).where(eq(user.id, owner.id));
	}
});

test("confirmar o vínculo não devolve dados internos", async () => {
	const [owner] = await db.select({ id: user.id }).from(user);
	assert.ok(owner);
	const id = crypto.randomUUID();
	await db.insert(telegramLink).values({
		id,
		userId: owner.id,
		tokenHash: "hash-interno",
		status: "awaiting_confirmation",
		expiresAt: new Date(Date.now() + 60_000),
	});
	const response = await post(
		`/api/telegram/link/${id}/confirm`,
		{},
		{ Cookie: memberCookie },
	);
	assert.deepEqual(await response.json(), { id, status: "confirmed" });
});

test("falha ao gravar o acesso desfaz o cadastro", async () => {
	await db.execute(sql`ALTER TABLE user_access RENAME TO user_access_off`);
	const response = await silenceErrors(() => signUp("preso@x.test"));
	await db.execute(sql`ALTER TABLE user_access_off RENAME TO user_access`);
	assert.notEqual(response.status, 200);
	const leftovers = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, "preso@x.test"));
	assert.deepEqual(leftovers, []);
	assert.equal((await signUp("preso@x.test")).status, 200);
});

test("o token de redefinição de senha não aparece no log", async () => {
	const lines: string[] = [];
	const originalLog = console.log;
	console.log = (line: string) => lines.push(line);
	await app.request(
		"/api/auth/reset-password/TOKEN-SECRETO?callbackURL=http://localhost:3001/reset-password",
	);
	console.log = originalLog;
	assert.ok(lines.length > 0);
	assert.equal(lines.join("\n").includes("TOKEN-SECRETO"), false);
});

test("falha no envio da remoção responde igual a e-mail fora da lista", async () => {
	const headers = { "x-real-ip": "10.0.0.1" };
	await post("/api/waitlist", { email: "lista@x.test" }, headers);
	testState.isEmailFailing = true;
	const statuses = await silenceErrors(async () => [
		(
			await post(
				"/api/waitlist/removal-request",
				{ email: "lista@x.test" },
				headers,
			)
		).status,
		(
			await post(
				"/api/waitlist/removal-request",
				{ email: "fora@x.test" },
				headers,
			)
		).status,
	]);
	testState.isEmailFailing = false;
	assert.deepEqual(statuses, [200, 200]);
});

test("um IP que insiste na lista de espera é barrado sem afetar os outros", async () => {
	const statuses: number[] = [];
	const join = (ip: string, index: number) =>
		post("/api/waitlist", { email: `p${index}@x.test` }, { "x-real-ip": ip });
	for (let index = 0; index < 11; index++)
		statuses.push((await join("10.0.0.2", index)).status);
	assert.deepEqual(statuses, [...Array(10).fill(200), 429]);
	assert.equal((await join("10.0.0.3", 99)).status, 200);
});

test("os e-mails de remoção param no teto diário", async () => {
	testState.emails.length = 0;
	for (let index = 0; index < 40; index++) {
		const headers = { "x-real-ip": `10.1.0.${index}` };
		const email = `teto${index}@x.test`;
		await post("/api/waitlist", { email }, headers);
		const response = await post(
			"/api/waitlist/removal-request",
			{ email },
			headers,
		);
		assert.equal(response.status, 200);
	}
	assert.ok(testState.emails.length > 0);
	assert.ok(
		testState.emails.length <= 30,
		`${testState.emails.length} enviados`,
	);
});

test("o pedido de redefinição não espera o envio do e-mail", async () => {
	const fetchBefore = globalThis.fetch;
	let finishEmail = () => {};
	globalThis.fetch = async (input, init) => {
		if (String(input).includes("api.resend.com")) {
			await new Promise<void>((resolve) => {
				finishEmail = resolve;
			});
			return Response.json({ id: "test" });
		}
		return fetchBefore(input, init);
	};
	try {
		const outcome = await Promise.race([
			post("/api/auth/request-password-reset", { email: "membro@x.test" }).then(
				({ status }) => status,
			),
			new Promise((resolve) => setTimeout(resolve, 1_000, "travou")),
		]);
		assert.equal(outcome, 200);
	} finally {
		finishEmail();
		globalThis.fetch = fetchBefore;
	}
});

test("tentativas de login são contadas no banco", async () => {
	const { createAuth } = await import("@fiscal-de-bolso/auth");
	const { betterAuth } = await import("better-auth");
	const { ENV } = await import("./env.server");
	const options = createAuth(ENV, db).options;
	const auth = betterAuth({
		...options,
		rateLimit: { ...options.rateLimit, enabled: true },
		advanced: {
			...options.advanced,
			ipAddress: { ipAddressHeaders: ["x-real-ip"] },
		},
	});
	const statuses: number[] = [];
	for (let attempt = 0; attempt < 4; attempt++)
		statuses.push(
			(
				await auth.handler(
					new Request("http://localhost:3000/api/auth/sign-in/email", {
						method: "POST",
						headers: {
							"Content-Type": "application/json",
							Origin: "http://localhost:3001",
							"x-real-ip": "10.2.0.1",
						},
						body: JSON.stringify({ email: "x@x.test", password: "errada-123" }),
					}),
				)
			).status,
		);
	assert.deepEqual(statuses, [401, 401, 401, 429]);
	const rows = await db.select({ count: rateLimit.count }).from(rateLimit);
	assert.equal(rows.length, 1);
});
