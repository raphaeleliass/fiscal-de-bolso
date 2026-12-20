CREATE UNIQUE INDEX "telegram_link_user_unique_idx" ON "telegram_link" ("user_id");--> statement-breakpoint
DROP INDEX "telegram_link_user_idx";--> statement-breakpoint
CREATE INDEX "request_limit_expiry_idx" ON "request_limit" ("expires_at");
