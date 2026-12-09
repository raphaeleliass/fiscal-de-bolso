import { createFileRoute, Link } from "@tanstack/react-router";
import { WaitlistRemovalRequestForm } from "@/components/waitlist-removal-request-form";

export const Route = createFileRoute("/privacidade")({
	component: PrivacyNotice,
	head: () => ({
		meta: [{ title: "Privacidade da lista de espera — Fiscal de Bolso" }],
	}),
});

function PrivacyNotice() {
	return (
		<main id="conteudo" className="landing py-12 sm:py-16" data-landing="">
			<article className="flex max-w-2xl flex-col gap-10">
				<header className="flex flex-col gap-4">
					<h1>Privacidade da lista de espera</h1>
					<p>
						Esta página explica o que acontece com o seu e-mail quando você
						entra na lista de espera do Fiscal de Bolso. Ela trata apenas da
						lista de espera.
					</p>
					<small>Atualizada em 6 de dezembro de 2026.</small>
				</header>

				<section
					aria-labelledby="dados-guardados"
					className="flex flex-col gap-3"
				>
					<h2 id="dados-guardados" className="text-xl sm:text-2xl">
						O que guardamos
					</h2>
					<p>
						O endereço de e-mail que você informa e a data e o horário da
						inscrição. Nada mais é pedido no formulário.
					</p>
				</section>

				<section
					aria-labelledby="uso-dos-dados"
					className="flex flex-col gap-3"
				>
					<h2 id="uso-dos-dados" className="text-xl sm:text-2xl">
						Para que usamos
					</h2>
					<p>
						Para avisar sobre o acesso ao Fiscal de Bolso e enviar o convite
						quando houver vaga.
					</p>
				</section>

				<section
					aria-labelledby="servicos-usados"
					className="flex flex-col gap-3"
				>
					<h2 id="servicos-usados" className="text-xl sm:text-2xl">
						Onde ficam os dados
					</h2>
					<p>
						A lista fica em um banco de dados hospedado pela Neon. Os e-mails
						são enviados pela Resend. Seu endereço só é repassado à Resend
						quando enviamos uma mensagem para você.
					</p>
				</section>

				<section
					aria-labelledby="remover-email"
					className="flex flex-col gap-4"
				>
					<h2 id="remover-email" className="text-xl sm:text-2xl">
						Remover seu e-mail
					</h2>
					<p>
						Seu e-mail fica na lista até você pedir a remoção. Informe o
						endereço abaixo e enviaremos um link para confirmar que o pedido é
						seu. Depois da confirmação, o e-mail é apagado da lista.
					</p>
					<div className="w-full max-w-md">
						<WaitlistRemovalRequestForm />
					</div>
				</section>

				<Link
					to="/"
					className="inline-flex min-h-11 items-center self-start underline underline-offset-4"
				>
					Voltar à página inicial
				</Link>
			</article>
		</main>
	);
}
