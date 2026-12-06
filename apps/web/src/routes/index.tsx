import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiArrowDownLine } from "@remixicon/react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { LandingLedger } from "@/components/landing-ledger";
import { requestWaitlist } from "@/components/landing-waitlist-request";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ENV } from "@/env.public";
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
			"Mande o valor e a descrição na conversa, na hora em que pagar, sem abrir a web.",
	},
	{
		channel: "Web",
		title: "Encontre um gasto",
		description:
			"Você poderá buscar despesas por descrição ou valor no seu histórico.",
	},
	{
		channel: "Web",
		title: "Corrija o que precisar",
		description:
			"Você poderá ajustar o valor e a descrição de um registro pela web.",
	},
];

function HomeComponent() {
	const motionScope = useLandingMotion();
	const [email, setEmail] = useState("");
	const [status, setStatus] = useState<
		"idle" | "loading" | "success" | "error"
	>("idle");
	const [errorMessage, setErrorMessage] = useState("");
	const [invalidEmail, setInvalidEmail] = useState(false);

	async function joinWaitlist(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (status === "loading") return;
		setStatus("loading");
		setErrorMessage("");
		setInvalidEmail(false);
		try {
			const response = await requestWaitlist(
				`${ENV.VITE_SERVER_URL}/api/waitlist`,
				email,
			);
			if (!response.ok) {
				setInvalidEmail(response.status === 400 || response.status === 422);
				setErrorMessage(
					response.status === 429
						? "Muitas tentativas de inscrição. Aguarde alguns minutos e tente novamente."
						: response.status === 400 || response.status === 422
							? "Confira se o e-mail está completo, como voce@exemplo.com, e tente novamente."
							: "Não foi possível concluir a inscrição agora. Seu e-mail continua no campo; tente novamente mais tarde.",
				);
				setStatus("error");
				return;
			}
			setStatus("success");
			setEmail("");
		} catch (error) {
			setErrorMessage(
				error instanceof DOMException && error.name === "TimeoutError"
					? "A resposta demorou mais que o esperado. Sua inscrição não foi confirmada. Tente novamente."
					: "Não foi possível confirmar sua inscrição. Confira sua conexão e tente novamente.",
			);
			setStatus("error");
		}
	}

	return (
		<main ref={motionScope} className="landing">
			<section className="landing-hero" aria-labelledby="hero-title">
				<div className="landing-intro">
					<h1 id="hero-title">
						Anote seus gastos no Telegram.{" "}
						<span className="landing-headline-accent">
							Confira seus gastos na web.
						</span>
					</h1>
					<p className="landing-lead">
						Envie o valor e a descrição ao bot. A despesa entra no seu
						histórico, pronta para você conferir na web.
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
					<p className="landing-status">
						Em desenvolvimento. O primeiro acesso será por convite.
					</p>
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
				id="lista-de-espera"
				className="landing-section"
				aria-labelledby="waitlist-title"
			>
				<header className="landing-section-heading landing-section-heading-centered">
					<h2 id="waitlist-title">Entre na lista de espera</h2>
					<p>
						O acesso depende de convite e aprovação. A inscrição não libera uma
						conta.
					</p>
				</header>
				<div className="landing-form">
					<form onSubmit={joinWaitlist}>
						<FieldGroup>
							<Field>
								<FieldLabel htmlFor="waitlist-email">Seu e-mail</FieldLabel>
								<Input
									id="waitlist-email"
									type="email"
									name="email"
									variant="comfortable"
									autoComplete="email"
									required
									maxLength={254}
									value={email}
									readOnly={status === "loading"}
									aria-describedby="waitlist-help waitlist-feedback"
									aria-invalid={invalidEmail || undefined}
									onInvalid={() => {
										setInvalidEmail(true);
										setStatus("error");
										setErrorMessage(
											"Confira se o e-mail está completo, como voce@exemplo.com, e tente novamente.",
										);
									}}
									onChange={(event) => {
										setEmail(event.target.value);
										setInvalidEmail(false);
										setStatus("idle");
										setErrorMessage("");
									}}
									placeholder="voce@exemplo.com"
								/>
								<FieldDescription id="waitlist-help">
									Usaremos seu e-mail só para avisar sobre o acesso. Você pode
									removê-lo da lista quando quiser.{" "}
									<Link
										to="/privacidade"
										className="underline underline-offset-4"
									>
										Como tratamos seu e-mail
									</Link>
								</FieldDescription>
								<FieldDescription
									id="waitlist-feedback"
									aria-live="polite"
									className="landing-feedback"
								>
									{status === "success"
										? "Seu e-mail está na lista de espera."
										: status === "error"
											? errorMessage
											: ""}
								</FieldDescription>
							</Field>
							<Field>
								<Button type="submit" size="lg" disabled={status === "loading"}>
									{status === "loading"
										? "Enviando…"
										: "Entrar na lista de espera"}
								</Button>
							</Field>
						</FieldGroup>
					</form>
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
								O Fiscal de Bolso está em desenvolvimento. O acesso depende de
								convite e aprovação; a inscrição na lista não garante uma data
								de acesso.
							</AccordionContent>
						</AccordionItem>
						<AccordionItem value="faq-2">
							<AccordionTrigger>
								Preciso do Telegram para usar?
							</AccordionTrigger>
							<AccordionContent>
								Sim, para registrar. O envio de despesas foi pensado para a
								conversa com o bot do Telegram. A web servirá para consultar e
								organizar o que você registrou.
							</AccordionContent>
						</AccordionItem>
						<AccordionItem value="faq-3">
							<AccordionTrigger>
								Meus gastos do banco aparecem automaticamente?
							</AccordionTrigger>
							<AccordionContent>
								Não há importação automática de gastos bancários no fluxo
								apresentado. Você registra cada despesa enviando uma mensagem ao
								bot do Telegram.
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
