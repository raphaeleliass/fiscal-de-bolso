import {
	RiArrowDownLine,
	RiCheckDoubleLine,
	RiCheckLine,
} from "@remixicon/react";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/animation/gsap";
import { motion, motionAllowed } from "@/lib/animation/tokens";

interface IllustrativeExpense {
	sentAt: string;
	description: string;
	amount: string;
}

// Fictitious values: the message format is still undecided (PRODUCT.md).
const illustrativeExpenses: IllustrativeExpense[] = [
	{ sentAt: "08:14", description: "Café", amount: "12,50" },
	{ sentAt: "12:41", description: "Almoço", amount: "32,00" },
	{ sentAt: "18:05", description: "Ônibus", amount: "5,30" },
];

function useLedgerMotion() {
	const scope = useRef<HTMLElement>(null);

	useGSAP(
		() => {
			const media = gsap.matchMedia();
			media.add(motionAllowed, () => {
				const messages = gsap.utils.toArray<HTMLElement>(
					"[data-ledger-message]",
				);
				const rows = gsap.utils.toArray<HTMLElement>("[data-ledger-row]");
				const botReply = gsap.utils.toArray<HTMLElement>(
					"[data-ledger-bot-reply]",
				);
				const { startDelay, messageInterval, rowOffset, botReplyOffset } =
					motion.ledger;
				const timeline = gsap.timeline({ delay: startDelay });

				// Each message and its row overlap with the next pair, so the three
				// expenses read as one quick sequence rather than three waits.
				messages.forEach((message, index) => {
					const messageStart = index * messageInterval;
					timeline.from(
						message,
						{
							opacity: 0,
							y: motion.travel.message,
							duration: motion.duration.message,
							ease: motion.ease.entrance,
						},
						messageStart,
					);
					const row = rows[index];
					if (!row) return;
					timeline.from(
						row,
						{
							opacity: 0,
							duration: motion.duration.message,
							ease: motion.ease.entrance,
						},
						messageStart + rowOffset,
					);
					timeline.from(
						row,
						{
							backgroundColor: "var(--secondary)",
							duration: motion.duration.reveal,
							ease: motion.ease.reveal,
							clearProps: "backgroundColor",
						},
						"<",
					);
				});

				const lastMessageStart = (messages.length - 1) * messageInterval;
				timeline.from(
					botReply,
					{
						opacity: 0,
						y: motion.travel.message,
						duration: motion.duration.message,
						ease: motion.ease.entrance,
					},
					lastMessageStart + botReplyOffset,
				);
			});
			return () => media.revert();
		},
		{ scope, dependencies: [] },
	);

	return scope;
}

const lastExpense = illustrativeExpenses.at(-1);

export function LandingLedger() {
	const scope = useLedgerMotion();

	return (
		<figure ref={scope} className="ledger" aria-labelledby="ledger-caption">
			<div className="ledger-region">
				<p className="ledger-region-label">No Telegram</p>
				<ol className="ledger-chat" aria-label="Conversa com o bot">
					{illustrativeExpenses.map(({ sentAt, description, amount }) => (
						<li key={sentAt} className="ledger-message" data-ledger-message>
							<span>
								{amount} {description}
							</span>
							<span className="ledger-message-meta">
								<time>{sentAt}</time>
								<RiCheckDoubleLine aria-hidden="true" size={14} />
							</span>
						</li>
					))}
					{lastExpense ? (
						// Mirrors the bot's real text reply, without the category, which the
						// landing page doesn't promise.
						<li className="ledger-bot-reply" data-ledger-bot-reply>
							<span className="sr-only">Resposta do bot: </span>
							<RiCheckLine aria-hidden="true" size={14} />
							<span>
								Despesa registrada:{" "}
								<span className="whitespace-nowrap">
									R$ {lastExpense.amount} · {lastExpense.description}
								</span>
							</span>
						</li>
					) : null}
				</ol>
			</div>

			<div className="ledger-handoff" aria-hidden="true">
				<RiArrowDownLine size={16} />
				<span>vira registro</span>
			</div>

			<div className="ledger-region">
				<p className="ledger-region-label">No histórico da web</p>
				<table className="ledger-table">
					<thead>
						<tr>
							<th scope="col">Hora</th>
							<th scope="col">Descrição</th>
							<th scope="col" className="ledger-amount">
								Valor
							</th>
						</tr>
					</thead>
					<tbody>
						{illustrativeExpenses.map(({ sentAt, description, amount }) => (
							<tr key={sentAt} data-ledger-row>
								<td>
									<time>{sentAt}</time>
								</td>
								<td>{description}</td>
								<td className="ledger-amount">R$ {amount}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<figcaption id="ledger-caption">
				Exemplo ilustrativo com valores fictícios. O formato das mensagens ainda
				está em definição.
			</figcaption>
		</figure>
	);
}
