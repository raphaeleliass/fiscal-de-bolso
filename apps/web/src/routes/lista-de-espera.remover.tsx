import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ENV } from "@/env.public";

type RemovalLinkSearch = {
	email?: string;
	expira?: number;
	assinatura?: string;
};

/** A bad or expired link is an answer, not a failure: it has its own message. */
type RemovalOutcome = "removed" | "invalid-link";

const requestTimeoutMs = 15_000;

export const Route = createFileRoute("/lista-de-espera/remover")({
	component: ConfirmWaitlistRemoval,
	validateSearch: (search: Record<string, unknown>): RemovalLinkSearch => {
		const expiresAt = Number(search.expira);
		return {
			email: typeof search.email === "string" ? search.email : undefined,
			expira: Number.isSafeInteger(expiresAt) ? expiresAt : undefined,
			assinatura:
				typeof search.assinatura === "string" ? search.assinatura : undefined,
		};
	},
	head: () => ({
		meta: [
			{ title: "Remover da lista de espera — Fiscal de Bolso" },
			// The URL carries the person's email and a signature.
			{ name: "robots", content: "noindex" },
			{ name: "referrer", content: "no-referrer" },
		],
	}),
});

function ConfirmWaitlistRemoval() {
	const { email, expira: expiresAt, assinatura: signature } = Route.useSearch();
	const hasCompleteLink = Boolean(email && expiresAt && signature);
	// Removal waits for a click: email scanners open links automatically, and a
	// GET that deleted data would remove people who never asked.
	const removal = useMutation({
		mutationFn: async (): Promise<RemovalOutcome> => {
			const response = await fetch(
				`${ENV.VITE_SERVER_URL}/api/waitlist/removal`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ email, expiresAt, signature }),
					signal: AbortSignal.timeout(requestTimeoutMs),
				},
			);
			if (response.ok) return "removed";
			if (response.status === 400 || response.status === 422)
				return "invalid-link";
			throw new Error(`Removal failed with HTTP ${response.status}`);
		},
	});

	return (
		<main id="conteudo" className="landing py-12 sm:py-16" data-landing="">
			<div className="flex max-w-xl flex-col items-start gap-6">
				<h1>Remover da lista de espera</h1>
				{!hasCompleteLink || removal.data === "invalid-link" ? (
					<InvalidRemovalLink />
				) : removal.data === "removed" ? (
					<div role="status" className="flex items-start gap-3">
						<RiCheckLine aria-hidden="true" className="mt-1 size-5 shrink-0" />
						<p>
							Pronto. <strong>{email}</strong> não está mais na lista de espera
							do Fiscal de Bolso.
						</p>
					</div>
				) : (
					<>
						<p>
							Confirme para apagar <strong>{email}</strong> da lista de espera.
							Você poderá se inscrever de novo quando quiser.
						</p>
						<Button
							size="lg"
							variant="destructive"
							disabled={removal.isPending}
							onClick={() => removal.mutate()}
						>
							{removal.isPending ? "Removendo…" : "Remover meu e-mail"}
						</Button>
						<p
							aria-live="polite"
							className="text-destructive flex min-h-6 items-start gap-2"
						>
							{removal.isError ? (
								<>
									<RiErrorWarningLine
										aria-hidden="true"
										className="mt-1 size-4 shrink-0"
									/>
									<span>
										Não foi possível remover agora. Seu e-mail continua na
										lista; tente novamente em alguns minutos.
									</span>
								</>
							) : null}
						</p>
					</>
				)}
				<Link
					to="/"
					className="inline-flex min-h-11 items-center underline underline-offset-4"
				>
					Voltar à página inicial
				</Link>
			</div>
		</main>
	);
}

function InvalidRemovalLink() {
	return (
		<div role="alert" className="flex items-start gap-3">
			<RiErrorWarningLine
				aria-hidden="true"
				className="text-destructive mt-1 size-5 shrink-0"
			/>
			<p>
				Este link de remoção está incompleto ou expirou. Peça um novo na{" "}
				<Link
					to="/privacidade"
					hash="remover-email"
					className="underline underline-offset-4"
				>
					página de privacidade
				</Link>
				.
			</p>
		</div>
	);
}
