import { RiTelegram2Line } from "@remixicon/react";

type LedgerFooterProps = {
	/** Set only while Telegram is connected. */
	botUrl?: string;
	/** Whether the listed rows carry the Telegram marker. */
	hasBotEntries: boolean;
};

// One quiet line under the ledger: what the Telegram marker on a row means,
// and the bot's message format for whoever forgot it.
export function LedgerFooter({ botUrl, hasBotEntries }: LedgerFooterProps) {
	if (!botUrl && !hasBotEntries) return null;

	return (
		<p className="text-muted-foreground border-border flex flex-wrap items-center gap-x-2 border-t px-1 pt-3 text-xs">
			<RiTelegram2Line aria-hidden="true" className="size-3.5" />
			{/* Screen readers hear "pelo Telegram" in each row's name already. */}
			{hasBotEntries && (
				<span aria-hidden="true">
					{botUrl
						? "marca o que veio pelo bot."
						: "marca o que veio pelo bot do Telegram."}
				</span>
			)}
			{botUrl && (
				<>
					<span>
						No Telegram, mande{" "}
						<code className="bg-muted text-foreground px-1 py-0.5 whitespace-nowrap">
							12,50 Café
						</code>
					</span>
					<span aria-hidden="true">·</span>
					<a
						href={botUrl}
						target="_blank"
						rel="noreferrer"
						className="text-foreground focus-visible:outline-foreground inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 sm:min-h-9"
					>
						Abrir bot
					</a>
				</>
			)}
		</p>
	);
}
