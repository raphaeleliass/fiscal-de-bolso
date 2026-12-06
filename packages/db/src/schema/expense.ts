import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const expense = pgTable(
	"expense",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		description: text("description").notNull(),
		category: text("category"),
		amountCents: integer("amount_cents").notNull(),
		recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
	},
	(table) => [
		index("expense_user_date_idx").on(table.userId, table.recordedAt),
	],
);

export const expenseDraft = pgTable(
	"expense_draft",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		description: text("description").notNull(),
		category: text("category").notNull(),
		amountCents: integer("amount_cents").notNull(),
		recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
	},
	(table) => [index("expense_draft_expiry_idx").on(table.expiresAt)],
);
