import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";

export const errorMiddleware: ErrorHandler = (error, c) => {
	if (error instanceof HTTPException) {
		return c.json({ error: error.message }, error.status);
	}
	console.error(error);
	return c.json({ error: "Erro interno do servidor" }, 500);
};
