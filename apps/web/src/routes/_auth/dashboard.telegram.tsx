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
				{/* What the page is for, true in every state; the card below says
				    where the person stands and what to do next. */}
				<p className="text-muted-foreground max-w-prose text-sm text-pretty">
					Registre despesas mandando uma mensagem ao bot, na hora em que pagar.
				</p>
			</header>
			<TelegramConnection />
		</>
	);
}
