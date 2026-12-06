import { RiArrowDownLine } from "@remixicon/react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { LandingLedger } from "@/components/landing-ledger";
import { LandingWaitlistForm } from "@/components/landing-waitlist-form";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useLandingMotion } from "@/lib/animation/use-landing-motion";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/")({
	component: HomeComponent,
	beforeLoad: async () => {
		const session = await authClient.getSession();
		if (session.data) throw redirect({ to: "/dashboard", replace: true });
	},
});

const plannedSteps = [
	{
		channel: "Telegram",
		title: "Envie o gasto ao bot",
		description:
			"Você vai mandar o valor e a descrição na conversa, na hora em que pagar, sem abrir a web.",
	},
	{
		channel: "Web",
		title: "Encontre um gasto",
		description:
			"Você vai poder buscar despesas por descrição ou valor no seu histórico.",
	},
	{
		channel: "Web",
		title: "Corrija o que precisar",
		description:
			"Você vai poder ajustar o valor e a descrição de um registro pela web.",
	},
];

const telegramReasons = [
	{
		title: "Nenhum app novo para abrir",
		description:
			"O registro acontece numa conversa do Telegram, o mesmo aplicativo em que você já troca mensagens.",
	},
	{
		title: "Na hora, não no fim do mês",
		description:
			"Anotar no momento do pagamento evita reconstruir o mês de memória e esquecer o café de terça.",
	},
	{
		title: "Sem acesso ao seu banco",
		description:
			"O Fiscal de Bolso não pede senha nem conexão com a sua conta bancária. Você decide o que registrar.",
	},
];

function HomeComponent() {
	const motionScope = useLandingMotion();
	return (
		<main ref={motionScope} className="landing">
			<section className="landing-hero" aria-labelledby="hero-title">
				<div className="landing-intro">
					<h1 id="hero-title">
						Anote cada gasto no Telegram, na hora.{" "}
						<span className="landing-headline-accent">
							Confira tudo na web depois.
						</span>
					</h1>
					<p className="landing-lead">
						O Fiscal de Bolso está em desenvolvimento e vai abrir por convite.
						Quando abrir, você vai mandar o valor e a descrição ao bot, e o
						registro vai aparecer no seu histórico na web.
					</p>
					<div className="landing-actions">
						<Button
							size="lg"
							nativeButton={false}
							role="link"
							render={<a href="#lista-de-espera" />}
						>
							<span className="landing-action-label">
								Entrar na lista de espera
								<RiArrowDownLine aria-hidden="true" />
							</span>
						</Button>
						<Button
							variant="link"
							size="lg"
							className="px-0"
							nativeButton={false}
							role="link"
							render={<a href="#como-funciona" />}
						>
							<span className="landing-action-label">
								Ver como funciona
								<RiArrowDownLine aria-hidden="true" />
							</span>
						</Button>
					</div>
				</div>
				<LandingLedger />
			</section>

			<section
				id="como-funciona"
				className="landing-section"
				aria-labelledby="steps-title"
			>
				<header className="landing-section-heading landing-section-heading-centered">
					<h2 id="steps-title">Como vai funcionar</h2>
					<p>
						A primeira versão terá um caminho curto: registrar no Telegram e
						organizar na web.
					</p>
				</header>
				<ol className="landing-steps">
					{plannedSteps.map(({ channel, title, description }) => (
						<li key={title} className="landing-step">
							<span className="landing-step-channel">{channel}</span>
							<h3>{title}</h3>
							<p>{description}</p>
						</li>
					))}
				</ol>
			</section>

			<section
				id="por-que-telegram"
				className="landing-section"
				aria-labelledby="reasons-title"
			>
				<header className="landing-section-heading landing-section-heading-centered">
					<h2 id="reasons-title">Por que no Telegram</h2>
					<p>
						Um registro só ajuda se for feito. Por isso o caminho para anotar um
						gasto precisa ser o mais curto possível.
					</p>
				</header>
				<ul className="landing-steps">
					{telegramReasons.map(({ title, description }) => (
						<li key={title} className="landing-step landing-reason">
							<h3>{title}</h3>
							<p>{description}</p>
						</li>
					))}
				</ul>
			</section>

			<section
				id="lista-de-espera"
				className="landing-section"
				aria-labelledby="waitlist-title"
			>
				<header className="landing-section-heading landing-section-heading-centered">
					<h2 id="waitlist-title">Entre na lista de espera</h2>
					<p>
						Deixe seu e-mail e avisamos quando houver vaga. O acesso abre por
						convite, e cada conta passa por aprovação.
					</p>
				</header>
				<div className="landing-form">
					<LandingWaitlistForm />
				</div>
			</section>

			<section
				id="duvidas"
				className="landing-section landing-faq"
				aria-labelledby="faq-title"
			>
				<header className="landing-section-heading">
					<h2 id="faq-title">Dúvidas sobre o acesso</h2>
				</header>
				<div className="landing-faq-body">
					<Accordion multiple>
						<AccordionItem value="faq-1">
							<AccordionTrigger>Quando posso começar a usar?</AccordionTrigger>
							<AccordionContent>
								Ainda não há data. Os convites vão para quem está na lista de
								espera, e cada conta passa por aprovação antes do primeiro
								acesso.
							</AccordionContent>
						</AccordionItem>
						<AccordionItem value="faq-2">
							<AccordionTrigger>
								Preciso do Telegram para usar?
							</AccordionTrigger>
							<AccordionContent>
								Sim, para registrar. O envio de despesas foi pensado para a
								conversa com o bot do Telegram. A web vai servir para consultar
								e organizar o que você registrou.
							</AccordionContent>
						</AccordionItem>
						<AccordionItem value="faq-3">
							<AccordionTrigger>
								Meus gastos do banco aparecem automaticamente?
							</AccordionTrigger>
							<AccordionContent>
								Não. O Fiscal de Bolso não se conecta ao seu banco. Você
								registra cada despesa enviando uma mensagem ao bot do Telegram.
							</AccordionContent>
						</AccordionItem>
					</Accordion>
				</div>
			</section>

			<footer className="landing-footer">
				<div className="flex flex-wrap gap-x-4 gap-y-1">
					<span>Fiscal de Bolso</span>
					<a
						href="https://raphaelelias.dev"
						className="underline underline-offset-4"
					>
						Por Raphael Elias
					</a>
				</div>
				<Button
					variant="link"
					size="lg"
					nativeButton={false}
					role="link"
					render={<a href="#inicio" />}
				>
					Voltar ao início <span aria-hidden="true">↑</span>
				</Button>
			</footer>
		</main>
	);
}
