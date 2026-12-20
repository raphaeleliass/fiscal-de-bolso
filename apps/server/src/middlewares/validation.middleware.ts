import type { Hook } from "@hono/zod-openapi";
import type { ZodType } from "zod";
import type { AppEnv } from "./auth.middleware";

export const validationHook: Hook<ZodType, AppEnv, string, unknown> = (
	result,
	c,
) => {
	if (!result.success) return c.json({ error: "Dados inválidos" }, 400);
};
