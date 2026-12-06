import assert from "node:assert/strict";
import { test } from "node:test";
import { requestWaitlist } from "./landing-waitlist-request";

test("timeout aborts, ignores late success and permits a fresh request", async () => {
	const originalFetch = globalThis.fetch;
	let signal: AbortSignal | undefined;
	let resolveLate: ((response: Response) => void) | undefined;
	try {
		globalThis.fetch = (async (_url, options) => {
			signal = options?.signal as AbortSignal;
			return new Promise<Response>((resolve) => {
				resolveLate = resolve;
			});
		}) as typeof fetch;
		const attempt = requestWaitlist(
			"https://example.invalid/api/waitlist",
			"test@example.invalid",
			5,
		);
		await assert.rejects(attempt, { name: "TimeoutError" });
		assert.equal(signal?.aborted, true);
		resolveLate?.(new Response(null, { status: 200 }));
		await assert.rejects(attempt, { name: "TimeoutError" });
		globalThis.fetch = (async (_url, options) => {
			assert.equal(
				options?.body,
				JSON.stringify({ email: "test@example.invalid" }),
			);
			assert.equal(options?.signal?.aborted, false);
			return new Response(null, { status: 200 });
		}) as typeof fetch;
		assert.equal(
			(
				await requestWaitlist(
					"https://example.invalid/api/waitlist",
					"test@example.invalid",
					50,
				)
			).ok,
			true,
		);
	} finally {
		globalThis.fetch = originalFetch;
	}
});
