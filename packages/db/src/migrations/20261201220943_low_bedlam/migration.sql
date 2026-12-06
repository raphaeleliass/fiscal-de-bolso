CREATE TABLE "waitlist" (
	"email" text PRIMARY KEY,
	"created_at" timestamp DEFAULT now() NOT NULL
);
