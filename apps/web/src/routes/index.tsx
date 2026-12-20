import { RiArrowUpLine } from "@remixicon/react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import Lenis from "lenis";
import { useEffect } from "react";
import "lenis/dist/lenis.css";
import { BotDraft } from "@/components/landing-bot-draft";
import { LandingTicker } from "@/components/landing-ticker";
import {
	LandingVoiceDraft,
	LandingVoiceNote,
} from "@/components/landing-voice-demo";
import { LandingWaitlistForm } from "@/components/landing-waitlist-form";
import { LandingWebPreview } from "@/components/landing-web-preview";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useLandingScrollMotion } from "@/lib/animation/use-landing-scroll-motion";
import { useVoiceDemoMotion } from "@/lib/animation/use-voice-demo-motion";
import { sessionQueryOptions } from "@/lib/session-query";

export const Route = createFileRoute("/")({
	component: HomeComponent,
	beforeLoad: async ({ context }) => {
		const session = await context.queryClient.fetchQuery(sessionQueryOptions);
		if (session) throw redirect({ to: "/dashboard", replace: true });
	},
});

const webAbilities = [
	{
		title: "Busque em todos os meses",
		description: "Encontre um gasto pela descrição, mesmo de meses atrás.",
	},
	{
		title: "Corrija o que o bot anotou",
		description:
			"Ajuste valor, descrição, categoria ou data de qualquer registro.",
	},
	{
		title: "Desfaça na hora",
		description: "Toda edição e exclusão pode ser desfeita logo em seguida.",
	},
	{
		title: "Lance sem o bot",
		description:
			"Esqueceu de mandar na hora? Adicione a despesa direto na web.",
	},
];

// The real path from waitlist to the bot (README: invites and approval;
// the invite link expires in 48 hours, access.service.ts).
const accessSteps = [
	"Você deixa seu e-mail aqui.",
	"Quando houver vaga, o convite chega nesse e-mail. O link vale por 48 horas.",
	"Você cria a conta, e ela passa por aprovação.",
	"No painel, você conecta seu Telegram. O vínculo com o bot também é aprovado.",
];

const frequentQuestions = [
	{
		question: "Quando posso começar a usar?",
		answer:
			"Ainda não há data. Os convites vão para quem está na lista de espera, e cada conta passa por aprovação antes do primeiro acesso.",
	},
	{
		question: "Preciso do Telegram para usar?",
		answer:
			"É o jeito mais rápido de registrar: você manda a despesa ao bot na hora em que paga. Se preferir, também dá para lançar direto na web.",
	},
	{
		question: "E se o bot entender errado?",
		answer:
			"Antes de salvar, o bot mostra o valor, a descrição e a categoria que entendeu. Você confirma, cancela ou troca a categoria. Depois de salvo, ainda dá para corrigir na web.",
	},
	{
		question: "Meus gastos do banco aparecem automaticamente?",
		answer:
			"Não. O Fiscal de Bolso não se conecta ao seu banco. Só entra o que você mandar ao bot e confirmar.",
	},
];

// The bars that close into the inverted wall behind the bank statement.
const statementWallBars = Array.from({ length: 16 }, (_, bar) => bar);

function HomeComponent() {
	useEffect(() => {
		const lenis = new Lenis({
			autoRaf: true,
			anchors: true,
			respectReducedMotion: true,
		});
		return () => lenis.destroy();
	}, []);
	const landingScope = useLandingScrollMotion();
	const { scope: heroScope, replay: handleReplayExample } =
		useVoiceDemoMotion();
	return (
		<main ref={landingScope} id="conteudo" className="landing">
			<section
				ref={heroScope}
				className="landing-hero"
				aria-labelledby="hero-title"
			>
				<div className="landing-hero-title">
					<h1 id="hero-title">
						<span className="landing-headline-setup">Fale o gasto.</span> Nada é
						salvo antes do seu OK.
					</h1>
				</div>
				{/* Its own grid item: under the h1 on wide screens, after the form on
				    phones, where the demo already shows what it says. */}
				<p className="landing-lead">
					Mande ao bot do Telegram um áudio de até 10 segundos ou uma mensagem.
					Ele devolve valor, descrição e categoria e só salva quando você
					confirma.
				</p>
				<LandingVoiceNote onReplay={handleReplayExample} />
				<div className="landing-hero-form">
					<LandingWaitlistForm privacyNote="link" />
				</div>
				<LandingVoiceDraft />
			</section>

			<LandingTicker />

			<section
				id="por-texto"
				className="landing-section"
				aria-labelledby="text-title"
			>
				<header className="landing-section-heading">
					<h2 id="text-title">Prefere digitar? Funciona igual.</h2>
					<p>
						Escreva o valor e a descrição, como num bloco de notas. Se a
						categoria não for a certa, troque antes de confirmar.
					</p>
				</header>
				<figure className="text-demo" aria-labelledby="text-demo-caption">
					<p className="text-demo-message">
						<span className="sr-only">Você escreve: </span>
						<span className="text-demo-typed" data-typed-message>
							12,50 Café
						</span>
					</p>
					<BotDraft
						amountCents={1250}
						description="Café"
						category="Alimentação"
					/>
					<figcaption id="text-demo-caption" className="landing-demo-caption">
						Exemplo com valor fictício.
					</figcaption>
				</figure>
			</section>

			<section
				id="na-web"
				className="landing-section"
				aria-labelledby="web-title"
			>
				<header className="landing-section-heading">
					<h2 id="web-title">Na web, o mês inteiro em ordem.</h2>
					<p>
						O total do mês, quanto foi para cada categoria e cada registro, com
						o valor alinhado para ler de relance.
					</p>
					<ul className="landing-abilities">
						{webAbilities.map(({ title, description }) => (
							<li key={title}>
								<h3>{title}</h3>
								<p>{description}</p>
							</li>
						))}
					</ul>
				</header>
				<LandingWebPreview />
			</section>

			<section className="landing-statement" aria-labelledby="bank-title">
				<div className="statement-wall" aria-hidden="true">
					{statementWallBars.map((bar) => (
						<span key={bar} />
					))}
				</div>
				<h2 id="bank-title">
					O Fiscal de Bolso não pede a{" "}
					<span className="statement-strike">senha</span> do seu banco.
				</h2>
				<p>
					Nem conexão com a sua conta, nem leitura de extrato. Só entra o que
					você mandar ao bot e confirmar.
				</p>
			</section>

			<section
				id="lista-de-espera"
				className="landing-section"
				aria-labelledby="waitlist-title"
			>
				<header className="landing-section-heading">
					<h2 id="waitlist-title">Entre na lista de espera</h2>
					<p>Do e-mail ao primeiro gasto pelo bot, são quatro passos.</p>
					<ol className="landing-access-steps">
						{accessSteps.map((step) => (
							<li key={step}>{step}</li>
						))}
					</ol>
				</header>
				<div className="landing-form">
					<LandingWaitlistForm />
				</div>
			</section>

			<section
				id="duvidas"
				className="landing-section"
				aria-labelledby="faq-title"
			>
				<header className="landing-section-heading">
					<h2 id="faq-title">Dúvidas frequentes</h2>
				</header>
				<Accordion multiple>
					{frequentQuestions.map(({ question, answer }) => (
						<AccordionItem key={question} value={question}>
							<AccordionTrigger>{question}</AccordionTrigger>
							<AccordionContent>{answer}</AccordionContent>
						</AccordionItem>
					))}
				</Accordion>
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
					render={<a href="#lista-de-espera" />}
				>
					Entrar na lista de espera
					<RiArrowUpLine aria-hidden="true" />
				</Button>
			</footer>
		</main>
	);
}
