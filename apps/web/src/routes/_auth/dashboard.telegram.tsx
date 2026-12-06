import { createFileRoute } from "@tanstack/react-router";
import { TelegramConnection } from "./-dashboard/telegram-connection";

export const Route = createFileRoute("/_auth/dashboard/telegram")({
	component: TelegramPage,
});

function TelegramPage() {
	return (
		<>
			<header className="flex flex-col gap-2">
				<h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
					Telegram
				</h1>
				<p className="text-muted-foreground max-w-prose text-sm">
					Conecte sua conta do Telegram para registrar despesas mandando uma
					mensagem ao bot.
				</p>
			</header>
			<TelegramConnection />
		</>
	);
}
