import { requestLimit } from "@fiscal-de-bolso/db/schema/request-limit";
import { lte, or, sql } from "drizzle-orm";
import { db } from "./services";

/**
 * Counts one use of `key` and says whether it is still within `max` uses per
 * window. The count lives in the database because each serverless instance has
 * its own memory, and it is one statement so parallel requests can't slip by.
 */
export async function isWithinLimit(
	key: string,
	max: number,
	windowMs: number,
) {
	const expiresAt = new Date(Date.now() + windowMs);
	const isExpired = lte(requestLimit.expiresAt, sql`now()`);
	const [current] = await db
		.insert(requestLimit)
		.values({ key, count: 1, expiresAt })
		.onConflictDoUpdate({
			target: requestLimit.key,
			// Once saturated, rejected requests need no new row version.
			setWhere: or(isExpired, lte(requestLimit.count, max)),
			set: {
				count: sql`CASE WHEN ${isExpired} THEN 1 ELSE LEAST(${requestLimit.count} + 1, ${max + 1}) END`,
				expiresAt: sql`CASE WHEN ${isExpired} THEN excluded.expires_at ELSE ${requestLimit.expiresAt} END`,
			},
		})
		.returning({ count: requestLimit.count });
	// Someone new starting a window is a good moment to drop finished ones.
	if (current?.count === 1)
		await db
			.delete(requestLimit)
			.where(lte(requestLimit.expiresAt, new Date()));
	return current !== undefined && current.count <= max;
}
