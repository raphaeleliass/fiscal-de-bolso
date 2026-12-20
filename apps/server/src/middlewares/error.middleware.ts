import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { ENV } from "../env.server";

export const errorMiddleware: ErrorHandler = (error, c) => {
	if (error instanceof HTTPException) {
		return c.json({ error: error.message }, error.status);
	}
	if (ENV.NODE_ENV === "production")
		console.error("Erro inesperado na API", error.name);
	else console.error(error);
	return c.json({ error: "Erro interno do servidor" }, 500);
};
