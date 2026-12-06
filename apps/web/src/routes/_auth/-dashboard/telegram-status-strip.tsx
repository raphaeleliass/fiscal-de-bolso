import { RiArrowRightUpLine, RiTelegram2Line } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button";
import {
	type CurrentAccount,
	telegramIdentity,
	telegramStatusLabel,
} from "@/lib/account";

type TelegramStatusStripProps = { account: CurrentAccount };

// On the ledger, Telegram is either a one-line status (connected) or the one
// thing to set up first (not connected). The full flow lives on its own page.
export function TelegramStatusStrip({ account }: TelegramStatusStripProps) {
	const link = account.telegram;

	if (link?.status === "approved")
		return (
			<p className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
				<span className="inline-flex items-center gap-2">
					<RiTelegram2Line aria-hidden="true" className="size-4" />
					Telegram conectado
					{telegramIdentity(link) && ` · ${telegramIdentity(link)}`}
				</span>
				{account.telegramBotUrl && (
					<a
						href={account.telegramBotUrl}
						target="_blank"
						rel="noreferrer"
						className="text-foreground inline-flex min-h-11 items-center gap-1 underline underline-offset-4"
					>
						Abrir bot
						<RiArrowRightUpLine aria-hidden="true" className="size-4" />
					</a>
				)}
				<Link
					to="/dashboard/telegram"
					className="text-foreground inline-flex min-h-11 items-center underline underline-offset-4"
				>
					Gerenciar
				</Link>
			</p>
		);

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
