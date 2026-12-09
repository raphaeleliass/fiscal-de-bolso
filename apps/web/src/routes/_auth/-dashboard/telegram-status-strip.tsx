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

	// A connection under way needs at most one step, taken on the Telegram
	// page, so a single line points there.
	if (isWaiting) {
		return (
			<p className="text-muted-foreground flex flex-wrap items-center gap-x-2 px-1 text-sm">
				<span>Telegram: {telegramStatusLabel[link.status].toLowerCase()}.</span>
				<Link
					to="/dashboard/telegram"
					className="text-foreground hover:decoration-foreground decoration-muted-foreground inline-flex min-h-11 items-center underline underline-offset-4 sm:min-h-9"
				>
					{link.status === "awaiting_confirmation"
						? "Confirmar a conta"
						: "Ver conexão"}
				</Link>
			</p>
		);
	}

	const isRejected = link?.status === "rejected";
	return (
		<section
			aria-labelledby="telegram-setup-title"
			className="border-border flex items-center justify-between gap-3 border p-3 sm:p-5"
		>
			<div className="flex min-w-0 flex-col gap-1">
				<h2
					id="telegram-setup-title"
					className="font-heading text-sm font-semibold text-balance sm:text-base"
				>
					{isRejected
						? "O vínculo com o Telegram foi recusado"
						: "Conecte o Telegram"}
				</h2>
				{/* Phones keep this to one line so the ledger stays in view. */}
				<p className="text-muted-foreground hidden text-sm sm:block">
					{isRejected
						? "Um administrador recusou a conexão. Gere um novo link para tentar de novo."
						: "Para registrar despesas mandando uma mensagem ao bot, na hora em que pagar."}
				</p>
			</div>
			<Link
				to="/dashboard/telegram"
				className={buttonVariants({
					size: "lg",
					className: "shrink-0 max-sm:px-5",
				})}
			>
				{isRejected ? "Tentar de novo" : "Conectar"}
			</Link>
		</section>
	);
}
