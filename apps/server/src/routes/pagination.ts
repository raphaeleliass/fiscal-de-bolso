import { z } from "@hono/zod-openapi";

export const pageSize = 250;
export const pageQuery = z.object({
	offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
});
