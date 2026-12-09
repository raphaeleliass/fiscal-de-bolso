import type { PublicCoercedEnvSchema } from "./env";

export const ENV = {
	VITE_SERVER_URL: import.meta.env.DEV
		? window.location.origin
		: import.meta.env.VITE_SERVER_URL!,
	// Optional: an empty value means "no bot link".
	VITE_TELEGRAM_BOT_USERNAME:
		import.meta.env.VITE_TELEGRAM_BOT_USERNAME || undefined,
} satisfies Pick<
	PublicCoercedEnvSchema,
	"VITE_SERVER_URL" | "VITE_TELEGRAM_BOT_USERNAME"
>;
