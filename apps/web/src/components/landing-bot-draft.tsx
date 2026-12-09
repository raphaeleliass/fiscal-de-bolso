import { RiCheckLine } from "@remixicon/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The bot's real draft reply (apps/server/src/modules/telegram/
 * expense-draft-message.ts), drawn for the landing. The keys are an
 * illustration, so they are list items rather than buttons.
 */

export const draftLifetimeMinutes = 15;

const draftKeyLabels = ["Confirmar", "Cancelar", "Alterar categoria"];

// The bot's category list (apps/server/src/modules/expenses/gemini.ts).
const currency = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});

export function formatReais(amountCents: number) {
	return currency.format(amountCents / 100);
}

type BotDraftProps = {
	amountCents: number;
	description: string;
	category: string;
	/** The key shown as tapped, if any. */
	pressedKey?: string;
	/**
	 * After Confirmar, the real bot edits its message into this text and drops
	 * the keyboard. When given, the card renders both steps; `data-step` picks
	 * the visible one and defaults to the saved end state.
	 */
	savedMessage?: string;
	/**
	 * Shown where the keyboard was once the message is saved. Both share one
	 * grid cell, so the card keeps its height and nothing below it moves.
	 */
	afterSaved?: ReactNode;
	className?: string;
};

export function BotDraft({
	amountCents,
	description,
	category,
	pressedKey,
	savedMessage,
	afterSaved,
	className,
}: BotDraftProps) {
	const keyboard = (
		<ul className="bot-keyboard" aria-label="Botões da resposta do bot">
			{draftKeyLabels.map((keyLabel) => (
				<li
					key={keyLabel}
					className={cn(
						"bot-key",
						keyLabel === "Alterar categoria" && "bot-key-wide",
					)}
					data-pressed={keyLabel === pressedKey ? "true" : undefined}
					data-bot-key={keyLabel}
				>
					{keyLabel}
				</li>
			))}
		</ul>
	);

	return (
		<div
			className={cn("bot-draft", className)}
			data-bot-draft
			data-step={savedMessage ? "saved" : undefined}
		>
			<div className="bot-draft-message">
				<span className="bot-draft-sender">Fiscal de Bolso</span>
				<p className="bot-draft-summary">
					<span className="bot-draft-amount">{formatReais(amountCents)}</span>
					<span aria-hidden="true"> · </span>
					<span className="sr-only">, </span>
					{description}
					<span aria-hidden="true"> · </span>
					<span className="sr-only">, categoria </span>
					{category}
				</p>
				<div className="bot-draft-body">
					<div className="bot-draft-pending">
						<p className="bot-draft-note">
							Confirme em até {draftLifetimeMinutes} minutos para registrar.
						</p>
					</div>
					{savedMessage ? (
						<p className="bot-draft-saved">
							<RiCheckLine aria-hidden="true" size={16} />
							{savedMessage}
						</p>
					) : null}
				</div>
			</div>
			{savedMessage ? (
				<div className="bot-draft-after">
					{keyboard}
					{afterSaved}
				</div>
			) : (
				keyboard
			)}
		</div>
	);
}
