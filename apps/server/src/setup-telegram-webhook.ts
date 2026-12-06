import { Bot } from "grammy";
import { ENV } from "./env.server";

if (!ENV.TELEGRAM_BOT_TOKEN || !ENV.TELEGRAM_WEBHOOK_SECRET) {
	throw new Error("Configure TELEGRAM_BOT_TOKEN e TELEGRAM_WEBHOOK_SECRET");
}
const url = new URL(
	"/api/telegram/webhook",
	process.argv[2] ?? ENV.BETTER_AUTH_URL,
);
if (url.protocol !== "https:") throw new Error("O webhook precisa de HTTPS");
const bot = new Bot(ENV.TELEGRAM_BOT_TOKEN);
await bot.api.setWebhook(url.toString(), {
	secret_token: ENV.TELEGRAM_WEBHOOK_SECRET,
});
console.log(`Webhook registrado em ${url.origin}${url.pathname}`);
