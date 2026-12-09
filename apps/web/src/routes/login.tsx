import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthFact } from "@/components/auth-section/auth-fact";
import {
	AuthBackLink,
	AuthSection,
} from "@/components/auth-section/auth-section";
import { MaskedMonthTotal } from "@/components/auth-section/masked-month-total";
import { validateInvitation } from "@/components/auth-section/validate-invitation";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import { Button } from "@/components/ui/button";
import { ENV } from "@/env.public";
import { sessionQueryOptions } from "@/lib/session-query";

const telegramBotUrl = ENV.VITE_TELEGRAM_BOT_USERNAME
	? `https://t.me/${ENV.VITE_TELEGRAM_BOT_USERNAME.replace(/^@/, "")}`
	: undefined;

const newAccountNote =
	"Novas contas precisam de convite e aprovação do administrador.";

export const Route = createFileRoute("/login")({
	component: RouteComponent,
	beforeLoad: async ({ context }) => {
		const session = await context.queryClient.fetchQuery(sessionQueryOptions);
		if (session) throw redirect({ to: "/dashboard", replace: true });
	},
});

function RouteComponent() {
	const invite = new URLSearchParams(window.location.search).get("invite");
	const [showSignIn, setShowSignIn] = useState(!invite);
	const [invitation, setInvitation] = useState<
		"loading" | "valid" | "invalid" | "error"
	>("loading");
	const [emailHint, setEmailHint] = useState<string>();
	// Bumped by "Tentar novamente" to run the check again.
	const [checkAttempt, setCheckAttempt] = useState(0);
	// biome-ignore lint/correctness/useExhaustiveDependencies: checkAttempt only re-triggers the check.
	useEffect(() => {
		if (!invite) return;
		const controller = new AbortController();
		setInvitation("loading");
		validateInvitation(invite, controller.signal)
			.then((check) => {
				setInvitation(check.valid ? "valid" : "invalid");
				if (check.valid) setEmailHint(check.emailHint);
			})
			.catch(() => {
				if (!controller.signal.aborted) setInvitation("error");
			});
		return () => controller.abort();
	}, [invite, checkAttempt]);
	// The sign-up form shows while the invite is checked; only a failed
	// check replaces it.
	if (
		invite &&
		!showSignIn &&
		(invitation === "invalid" || invitation === "error")
	)
		return (
			<AuthSection
				stateKey={`invite-${invitation}`}
				title={
					invitation === "invalid"
						? "Convite inválido ou expirado"
						: "Não foi possível conferir o convite"
				}
				description={
					invitation === "invalid"
						? "Responda à mensagem em que recebeu seu convite para pedir um novo."
						: "Confira sua conexão e tente novamente."
				}
				hasPanel={false}
				footnote={newAccountNote}
			>
				{invitation === "error" && (
					<Button
						type="button"
						size="lg"
						onClick={() => setCheckAttempt((attempt) => attempt + 1)}
						className="w-full"
					>
						Tentar novamente
					</Button>
				)}
				{invitation === "invalid" ? (
					// Login is the only way forward from a dead invite.
					<Button
						type="button"
						size="lg"
						onClick={() => setShowSignIn(true)}
						className="w-full"
					>
						Voltar ao login
					</Button>
				) : (
					<AuthBackLink onClick={() => setShowSignIn(true)} />
				)}
			</AuthSection>
		);

	// Sign-up exists only behind an invite link; without one it's sign-in.
	if (showSignIn || !invite)
		return (
			<AuthSection
				stateKey="sign-in"
				title="Entrar na conta"
				description="Use seu e-mail e sua senha para ver as despesas que você mandou pelo Telegram."
				fact={<MaskedMonthTotal />}
				footnote={
					<>
						Novas contas precisam de convite e aprovação do administrador.
						Recebeu um convite? Abra o link do e-mail. Ainda não tem?{" "}
						<Link
							to="/"
							hash="lista-de-espera"
							className="text-foreground underline underline-offset-4"
						>
							Entre na lista de espera
						</Link>
						.
						{telegramBotUrl && (
							// Someone who came here to log a gasto belongs in the bot.
							<span className="mt-2 block">
								Para registrar um gasto,{" "}
								<a
									href={telegramBotUrl}
									target="_blank"
									rel="noreferrer"
									className="text-foreground underline underline-offset-4"
								>
									abra o bot no Telegram
								</a>
								.
							</span>
						)}
					</>
				}
			>
				<SignInForm
					hasInvite={invitation === "valid"}
					onSwitchToSignUp={() => setShowSignIn(false)}
				/>
			</AuthSection>
		);

	return (
		<AuthSection
			stateKey="sign-up"
			title="Criar conta"
			description="Preencha seus dados para aceitar o convite."
			fact={
				emailHint && (
					<AuthFact
						variant="text"
						value={emailHint}
						caption="Convite enviado para este e-mail"
					/>
				)
			}
			footnote={newAccountNote}
		>
			<SignUpForm
				invite={invite}
				emailHint={emailHint}
				onSwitchToSignIn={() => setShowSignIn(true)}
			/>
		</AuthSection>
	);
}
