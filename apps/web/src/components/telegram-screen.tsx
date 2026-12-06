import { Bubble, BubbleContent } from "@fiscal-de-bolso/ui/components/bubble";
import {
	RiArrowLeftSLine,
	RiAttachment2,
	RiCheckDoubleLine,
	RiCheckLine,
	RiSendPlaneFill,
} from "@remixicon/react";

import { Fragment } from "react";

export const expenses = [
	{ name: "Café", amount: "12,50" },
	{ name: "Almoço", amount: "32,00" },
];

export function TelegramScreen() {
	return (
		<div className="landing-example-screen">
			<div className="landing-example-chat-header">
				<RiArrowLeftSLine aria-hidden="true" size={18} />
				<span className="landing-example-chat-avatar" aria-hidden="true">
					FB
				</span>
				<div className="relative flex min-w-0 flex-col">
					<span className="landing-example-chat-name">Fiscal de Bolso</span>
					<span data-typing aria-hidden="true">
						digitando…
					</span>
				</div>
			</div>
			<div className="landing-example-chat-body">
				<span className="landing-example-chat-date">Hoje</span>
				<div className="landing-example-thread">
					{expenses.map(({ name, amount }) => (
						<Fragment key={name}>
							<Bubble align="end" className="max-w-none">
								<BubbleContent className="landing-example-chat-sent">
									<span>
										{amount} {name}
									</span>
									<span className="landing-example-chat-time">
										<span data-read="true">
											<RiCheckLine aria-hidden="true" size={13} />
											<RiCheckDoubleLine aria-hidden="true" size={13} />
										</span>
									</span>
								</BubbleContent>
							</Bubble>
							<Bubble variant="secondary" className="max-w-none">
								<BubbleContent className="landing-example-chat-received">
									<strong>Despesa registrada</strong>
									<span>
										{name} · R$ {amount}
									</span>
								</BubbleContent>
							</Bubble>
						</Fragment>
					))}
				</div>
			</div>
			<div className="landing-example-chat-composer" aria-hidden="true">
				<div className="landing-example-chat-input">
					<RiAttachment2 size={14} />
					<span>Mensagem</span>
				</div>
				<span className="landing-example-chat-send">
					<RiSendPlaneFill size={14} />
				</span>
			</div>
		</div>
	);
}
