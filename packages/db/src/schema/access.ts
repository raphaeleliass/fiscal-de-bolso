import {
	index,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const invitation = pgTable("invitation", {
	id: text("id").primaryKey(),
	email: text("email").notNull(),
	tokenHash: text("token_hash").notNull().unique(),
	role: text("role", { enum: ["admin", "member"] })
		.default("member")
		.notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	acceptedAt: timestamp("accepted_at"),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userAccess = pgTable("user_access", {
	userId: text("user_id")
		.primaryKey()
		.references(() => user.id, { onDelete: "cascade" }),
	role: text("role", { enum: ["admin", "member"] })
		.default("member")
		.notNull(),
	status: text("status", { enum: ["pending", "approved", "rejected"] })
		.default("pending")
		.notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const telegramLink = pgTable(
	"telegram_link",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		tokenHash: text("token_hash").notNull().unique(),
		telegramUserId: text("telegram_user_id"),
		telegramName: text("telegram_name"),
		telegramUsername: text("telegram_username"),
		chatId: text("chat_id"),
		status: text("status", {
			enum: [
				"pending",
				"awaiting_confirmation",
				"confirmed",
				"approved",
				"rejected",
			],
		})
			.default("pending")
			.notNull(),
		expiresAt: timestamp("expires_at").notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("telegram_link_user_idx").on(table.userId),
		uniqueIndex("telegram_link_telegram_user_idx").on(table.telegramUserId),
	],
);
