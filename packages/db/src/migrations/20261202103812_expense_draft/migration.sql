CREATE TABLE "expense_draft" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "expense_draft_expiry_idx" ON "expense_draft" ("expires_at");--> statement-breakpoint
ALTER TABLE "expense_draft" ADD CONSTRAINT "expense_draft_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;