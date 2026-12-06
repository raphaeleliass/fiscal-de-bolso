import type { Hook } from "@hono/zod-openapi";
import type { Env } from "hono";
import type { ZodType } from "zod";

export const validationHook: Hook<ZodType, Env, string, unknown> = (
	result,
	c,
) => {
	if (!result.success) return c.json({ error: "Dados inválidos" }, 400);
};
