import { createFileRoute } from "@tanstack/react-router";
import type { TelegramLinkStatus } from "@/lib/account";
import { useAccount } from "./-dashboard/account-context";
import { TelegramConnection } from "./-dashboard/telegram-connection";

export const Route = createFileRoute("/_auth/dashboard/telegram")({
	component: TelegramPage,
});

// The line under the heading says where the person stands, not what the
// page is for; the card below carries the steps.
const pageIntroByStatus: Partial<Record<TelegramLinkStatus, string>> = {
	approved:
		"Seu Telegram está conectado. Cada mensagem ao bot vira uma despesa no seu histórico.",
	pending: "Falta abrir o bot no Telegram e confirmar a conta aqui.",
	awaiting_confirmation: "Falta confirmar a conta do Telegram mostrada abaixo.",
	confirmed:
		"Você fez sua parte. Um administrador do Fiscal de Bolso revisa cada conexão antes de liberar o bot.",
	rejected:
		"Esta conexão não foi aprovada. Você pode gerar um novo link e tentar de novo.",
};

function TelegramPage() {
	const status = useAccount().data?.telegram?.status;
	const intro =
		(status && pageIntroByStatus[status]) ??
		"Conecte sua conta do Telegram para registrar despesas mandando uma mensagem ao bot, na hora em que pagar.";
	return (
		<>
			<header className="flex flex-col gap-2">
				<h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
					Telegram
				</h1>
				<p className="text-muted-foreground max-w-prose text-sm">{intro}</p>
			</header>
			<TelegramConnection />
		</>
	);
}
