// Loaded before every test file. Replaces each secret from .env and answers
// every network call locally, so a test can never reach the real database,
// Telegram, Resend or Gemini.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite, types } from "@electric-sql/pglite";

Object.assign(process.env, {
	NODE_ENV: "test",
	BETTER_AUTH_SECRET: "test-secret-with-at-least-32-characters",
	BETTER_AUTH_URL: "http://localhost:3000",
	CORS_ORIGIN: "http://localhost:3001",
	DATABASE_URL: "postgresql://test:test@database.test.invalid/test",
	RESEND_API_KEY: "fake-resend-key",
	EMAIL_FROM: "test@example.invalid",
	TELEGRAM_BOT_TOKEN: "1:fake-bot-token",
	TELEGRAM_BOT_USERNAME: "fake_bot_username",
	TELEGRAM_WEBHOOK_SECRET: "fake-webhook-secret-at-least-32-chars",
	GEMINI_API_KEY: "fake-gemini-key",
});

const migrationsUrl = new URL(
	"../../../../packages/db/src/migrations/",
	import.meta.url,
);

async function createDatabase() {
	const database = new PGlite();
	const migrationNames = readdirSync(migrationsUrl, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();
	for (const name of migrationNames)
		await database.exec(
			readFileSync(new URL(`${name}/migration.sql`, migrationsUrl), "utf8"),
		);
	return database;
}

let database: Promise<PGlite> | undefined;
export const testState = {
	queryCount: 0,
	emails: [] as Array<{ to: string[]; text: string }>,
	isEmailFailing: false,
};
// Test files run this module through `--import`, so they read the state from
// the global scope instead of getting a second copy of it.
Object.assign(globalThis, { testState });

type NeonQuery = { query: string; params: unknown[] };

// Neon's HTTP driver expects Postgres' own text output and parses it itself.
const asIs = (value: unknown) => value as string;
const typeIds = Object.values(types).filter((id) => typeof id === "number");
const textFormat = Object.fromEntries(typeIds.map((id) => [id, asIs]));

async function runQuery({ query, params }: NeonQuery) {
	database ??= createDatabase();
	testState.queryCount++;
	const result = await (await database).query(query, params, {
		rowMode: "array",
		parsers: textFormat,
		serializers: textFormat,
	});
	return {
		...result,
		rowCount: result.affectedRows ?? result.rows.length,
		command: "",
		rowAsArray: true,
	};
}

globalThis.fetch = async (input, init) => {
	const url = new URL(input instanceof Request ? input.url : input);
	if (url.hostname.endsWith("test.invalid")) {
		const body = JSON.parse(String(init?.body));
		try {
			if (!body.queries) return Response.json(await runQuery(body));
			await runQuery({ query: "BEGIN", params: [] });
			try {
				const results = [];
				for (const query of body.queries) results.push(await runQuery(query));
				await runQuery({ query: "COMMIT", params: [] });
				return Response.json({ results });
			} catch (error) {
				await runQuery({ query: "ROLLBACK", params: [] });
				throw error;
			}
		} catch (error) {
			return Response.json(
				{ message: (error as Error).message },
				{ status: 400 },
			);
		}
	}
	if (url.hostname === "api.resend.com") {
		if (testState.isEmailFailing) return new Response(null, { status: 409 });
		testState.emails.push(JSON.parse(String(init?.body)));
		return Response.json({ id: "test" });
	}
	throw new Error(`Chamada de rede bloqueada no teste: ${url.hostname}`);
};
