import assert from "node:assert/strict";
import { test } from "node:test";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { errorMiddleware } from "./error.middleware";
import { validationHook } from "./validation.middleware";

test("validação retorna 400 e erros inesperados retornam 500 sem expor detalhes", async () => {
	const app = new OpenAPIHono({ defaultHook: validationHook });
	app.onError(errorMiddleware);
	app.openapi(
		createRoute({
			method: "post",
			path: "/test",
			request: {
				body: {
					content: {
						"application/json": { schema: z.object({ email: z.email() }) },
					},
				},
			},
			responses: { 200: { description: "OK" } },
		}),
		() => {
			throw new Error("segredo interno");
		},
	);
	const invalid = await app.request("/test", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ email: "invalido" }),
	});
	assert.equal(invalid.status, 400);
	const originalError = console.error;
	console.error = () => {};
	try {
		const failure = await app.request("/test", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ email: "pessoa@exemplo.com" }),
		});
		assert.equal(failure.status, 500);
		assert.equal(
			JSON.stringify(await failure.json()).includes("segredo interno"),
			false,
		);
	} finally {
		console.error = originalError;
	}
});
