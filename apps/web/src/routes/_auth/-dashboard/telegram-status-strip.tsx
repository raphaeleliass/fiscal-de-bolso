import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button";
import { type CurrentAccount, telegramStatusLabel } from "@/lib/account";

type TelegramStatusStripProps = { account: CurrentAccount };

// Until Telegram is connected, setting it up is the one thing to do first.
// The full flow lives on its own page.
export function TelegramStatusStrip({ account }: TelegramStatusStripProps) {
	const link = account.telegram;

	// Once connected, the Telegram tab carries the status; the ledger keeps its
	// space for the expenses.
	if (link?.status === "approved") return null;

	const isWaiting =
		link?.status === "awaiting_confirmation" || link?.status === "confirmed";
	return (
		<section
			aria-labelledby="telegram-setup-title"
			className="border-border flex flex-col gap-3 border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
		>
			<div className="flex flex-col gap-1">
				<h2
					id="telegram-setup-title"
					className="font-heading text-base font-semibold"
				>
					{isWaiting
						? `Telegram: ${telegramStatusLabel[link.status].toLowerCase()}`
						: link?.status === "rejected"
							? "O vínculo com o Telegram foi recusado"
							: "Conecte o Telegram"}
				</h2>
				<p className="text-muted-foreground text-sm">
					{isWaiting
						? "Acompanhe a conexão para começar a registrar pelo bot."
						: "Para registrar despesas mandando uma mensagem ao bot, na hora em que pagar."}
				</p>
			</div>
			<Link
				to="/dashboard/telegram"
				className={buttonVariants({
					size: "lg",
					variant: isWaiting ? "outline" : "default",
				})}
			>
				{isWaiting
					? "Ver conexão"
					: link?.status === "rejected"
						? "Tentar de novo"
						: "Conectar Telegram"}
			</Link>
		</section>
	);
}
