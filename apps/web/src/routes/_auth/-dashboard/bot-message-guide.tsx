import type { ReactNode } from "react";

function Example({ children }: { children: ReactNode }) {
	return (
		<code className="bg-muted text-foreground px-1 py-0.5 whitespace-nowrap">
			{children}
		</code>
	);
}

// What the bot accepts, as the server parses it (parse-expense.ts and the
// voice handler in bot.ts). Keep this list in step with them.
export function BotMessageGuide() {
	return (
		<section
			aria-labelledby="bot-guide-title"
			className="flex max-w-prose flex-col gap-2 text-sm"
		>
			<h2 id="bot-guide-title" className="font-semibold">
				O que o bot entende
			</h2>
			<ul className="text-muted-foreground flex list-disc flex-col gap-1.5 pl-5 text-pretty">
				<li>
					O valor primeiro, depois a descrição: <Example>12,50 Café</Example>.
					Centavos são opcionais: <Example>30 Uber</Example>.
				</li>
				<li>
					Sem “R$” e sem ponto de milhar: <Example>1234,56 Aluguel</Example>.
				</li>
				<li>
					Um áudio de até 1 minuto dizendo o valor e o que foi. O bot mostra o
					que entendeu e pede confirmação.
				</li>
				<li>
					A data é a hora da mensagem, e o bot sugere a categoria. O que sair
					errado você corrige aqui no painel.
				</li>
			</ul>
		</section>
	);
}
