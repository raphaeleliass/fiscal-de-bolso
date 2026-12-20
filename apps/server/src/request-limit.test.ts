import assert from "node:assert/strict";
import { test } from "node:test";
import { requestLimit } from "@fiscal-de-bolso/db/schema/request-limit";
import { eq } from "drizzle-orm";
import { isWithinLimit } from "./request-limit";
import { db } from "./services";

test("limita requisições concorrentes e reabre a cota quando expira", async () => {
	const key = "request-limit:test";
	const results = await Promise.all(
		Array.from({ length: 8 }, () => isWithinLimit(key, 2, 60_000)),
	);
	assert.equal(results.filter(Boolean).length, 2);
	const [saturated] = await db
		.select()
		.from(requestLimit)
		.where(eq(requestLimit.key, key));
	assert.equal(saturated?.count, 3);
	assert.equal(await isWithinLimit(key, 2, 60_000), false);
	await db
		.update(requestLimit)
		.set({ expiresAt: new Date(0) })
		.where(eq(requestLimit.key, key));
	assert.equal(await isWithinLimit(key, 2, 60_000), true);
});
