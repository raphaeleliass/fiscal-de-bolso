import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Counters for the public endpoints. Kept apart from Better Auth's rate_limit,
// which deletes rows older than its own one-minute windows.
export const requestLimit = pgTable(
	"request_limit",
	{
		key: text("key").primaryKey(),
		count: integer("count").notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
	},
	(table) => [index("request_limit_expiry_idx").on(table.expiresAt)],
);
