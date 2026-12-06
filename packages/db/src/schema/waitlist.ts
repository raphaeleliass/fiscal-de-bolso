import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const waitlist = pgTable("waitlist", {
	email: text("email").primaryKey(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});
