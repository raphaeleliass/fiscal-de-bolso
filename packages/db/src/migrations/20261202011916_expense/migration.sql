CREATE TABLE "expense" (
	"id" text PRIMARY KEY,
	"user_id" text NOT NULL,
	"description" text NOT NULL,
	"category" text,
	"amount_cents" integer NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "expense_user_date_idx" ON "expense" ("user_id","recorded_at");--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;