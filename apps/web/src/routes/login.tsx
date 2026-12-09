import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import { ENV } from "@/env.public";
import { usePublicRouteMotion } from "@/lib/animation/use-public-route-motion";
import { sessionQueryOptions } from "@/lib/session-query";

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
	useEffect(() => {
		if (!invite) return;
		const controller = new AbortController();
		fetch(`${ENV.VITE_SERVER_URL}/api/invitations/validate`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ token: invite }),
			signal: controller.signal,
		})
			.then(async (response) => {
				if (!response.ok) throw new Error();
				const data = await response.json();
				setInvitation(data.valid ? "valid" : "invalid");
			})
			.catch(() => {
				if (!controller.signal.aborted) setInvitation("error");
			});
		return () => controller.abort();
	}, [invite]);
	if (invite && !showSignIn && invitation !== "valid")
		return (
			<AuthPage>
				<div role="status" className="flex flex-col gap-4">
					<h1 className="font-heading text-xl">
						{invitation === "loading"
							? "Conferindo convite…"
							: invitation === "invalid"
								? "Convite inválido ou expirado"
								: "Não foi possível conferir o convite"}
					</h1>
					<p className="text-muted-foreground text-sm">
						{invitation === "invalid"
							? "Responda à mensagem em que recebeu seu convite para pedir um novo."
							: invitation === "error"
								? "Confira sua conexão e recarregue a página para tentar novamente."
								: "Aguarde um momento."}
					</p>
					<button
						type="button"
						onClick={() => setShowSignIn(true)}
						className="underline"
					>
						Voltar ao login
					</button>
				</div>
			</AuthPage>
		);

	return showSignIn ? (
		<AuthPage>
			<SignInForm
				hasInvite={Boolean(invite)}
				onSwitchToSignUp={() => setShowSignIn(false)}
			/>
		</AuthPage>
	) : (
		<AuthPage>
			<SignUpForm
				invite={invite}
				onSwitchToSignIn={() => setShowSignIn(true)}
			/>
		</AuthPage>
	);
}

function AuthPage({ children }: { children: React.ReactNode }) {
	const motionScope = usePublicRouteMotion();
	return (
		<main id="conteudo" ref={motionScope} className="min-h-0 overflow-y-auto">
			<div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-6 px-5 py-8 sm:py-12">
				{children}
				<p className="text-muted-foreground text-center text-xs leading-relaxed">
					Fiscal de Bolso. Novas contas precisam de convite e aprovação do
					administrador.
				</p>
			</div>
		</main>
	);
}
