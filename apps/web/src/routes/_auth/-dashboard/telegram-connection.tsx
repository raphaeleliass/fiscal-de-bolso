import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { telegramIdentity, telegramStatusLabel } from "@/lib/account";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";
import { useAccount } from "./account-context";

// The connection is a handshake: create a link, open it in Telegram, confirm
// the account shown here, then wait for an admin to approve it.
export function TelegramConnection() {
	const account = useAccount();
	const action = useAction();
	const [startLink, setStartLink] = useState<string>();
	const [now, setNow] = useState(Date.now);
	const current = account.data;
	const link = current?.telegram;
	const expirable =
		link &&
		(link.status === "pending" || link.status === "awaiting_confirmation");
	const expires =
		expirable && link.expiresAt ? Date.parse(link.expiresAt) : undefined;
	const expired = expires !== undefined && expires <= now;
	const identity = link && telegramIdentity(link);
	useEffect(() => {
		if (expires === undefined || !Number.isFinite(expires)) return;
		const timer = window.setTimeout(
			() => setNow(Date.now()),
			Math.max(0, expires - Date.now()),
		);
		return () => window.clearTimeout(timer);
	}, [expires]);

	const approved = link?.status === "approved";
	const canGenerate =
		!link || expired || link.status === "pending" || link.status === "rejected";
	const canConfirm = !expired && link?.status === "awaiting_confirmation";
	return (
		<section
			aria-label="Conexão com o Telegram"
			className="border-border flex max-w-2xl flex-col gap-4 border p-5 sm:p-6"
		>
			<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
				<dt className="text-muted-foreground">Situação</dt>
				<dd role="status" className="font-semibold wrap-anywhere">
					{expired
						? "Link expirado"
						: link
							? telegramStatusLabel[link.status]
							: "Não conectado"}
				</dd>
				{identity && (
					<>
						<dt className="text-muted-foreground">Conta</dt>
						<dd className="wrap-anywhere">{identity}</dd>
					</>
				)}
			</dl>
			{approved ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Envie o valor em reais seguido da descrição. Exemplo:{" "}
					<strong className="whitespace-nowrap">12,50 Café</strong>.
				</p>
			) : expired ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Gere outro link para reiniciar a conexão.
				</p>
			) : canConfirm ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Confira a conta exibida e confirme a conexão. Depois, aguarde a
					aprovação.
				</p>
			) : link?.status === "confirmed" ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Você já confirmou a conta. O registro será liberado após a aprovação.
				</p>
			) : (
				<p className="text-muted-foreground max-w-prose text-sm">
					O link vale por 15 minutos. Abra o Telegram, toque em Iniciar e volte
					ao painel para confirmar a conta.
				</p>
			)}
			<div className="flex flex-wrap gap-2">
				{approved && current?.telegramBotUrl && (
					<a
						href={current.telegramBotUrl}
						className={buttonVariants({ size: "lg" })}
						target="_blank"
						rel="noreferrer"
					>
						Abrir bot
					</a>
				)}
				{!expired && startLink && canGenerate && (
					<a
						href={startLink}
						target="_blank"
						rel="noreferrer"
						className={buttonVariants({ size: "lg" })}
					>
						Abrir Telegram
					</a>
				)}
				{canGenerate && (
					<Button
						size="lg"
						variant={startLink && !expired ? "outline" : "default"}
						disabled={!!action.busy}
						onClick={() => {
							if (
								link?.status === "pending" &&
								!expired &&
								!window.confirm(
									"Gerar outro link invalida o anterior. Continuar?",
								)
							)
								return;
							void action.run(
								"telegram",
								() =>
									api<{ url: string }>("/api/telegram/link", {
										method: "POST",
									}),
								"Link criado. Abra o Telegram para iniciar a conexão.",
								({ url }) => {
									setStartLink(url);
									void account.reload();
								},
							);
						}}
					>
						{link ? "Gerar novo link" : "Criar link do Telegram"}
					</Button>
				)}
				{canConfirm && (
					<Button
						size="lg"
						disabled={!!action.busy}
						onClick={() =>
							void action.run(
								"telegram",
								() =>
									api(`/api/telegram/link/${link.id}/confirm`, {
										method: "POST",
									}).catch((error) => {
										void account.reload();
										throw error;
									}),
								"Conta confirmada. Aguarde a aprovação.",
								() => {
									account.setData((data) =>
										data
											? { ...data, telegram: { ...link, status: "confirmed" } }
											: data,
									);
									void account.reload();
								},
							)
						}
					>
						Confirmar este Telegram
					</Button>
				)}
				{link && (
					<Button
						size="lg"
						variant="outline"
						disabled={!!action.busy}
						onClick={() => {
							const detail = approved
								? " Novas despesas deixarão de ser registradas pelo bot."
								: " A solicitação atual será encerrada.";
							if (
								window.confirm(
									`Desvincular ${identity || "a conta do Telegram"}?${detail}`,
								)
							) {
								void action.run(
									"telegram",
									() => api("/api/telegram/link", { method: "DELETE" }),
									"Telegram desvinculado.",
									() => {
										setStartLink(undefined);
										account.setData((data) =>
											data ? { ...data, telegram: null } : data,
										);
										void account.reload();
									},
								);
							}
						}}
					>
						Desvincular
					</Button>
				)}
				<Button
					size="lg"
					variant="outline"
					disabled={account.loading || !!action.busy}
					onClick={() => void account.reload()}
				>
					{account.loading ? "Atualizando…" : "Atualizar conexão"}
				</Button>
			</div>
			{action.feedback("telegram")}
			{account.error && (
				<p className="text-muted-foreground text-sm" role="status">
					A conexão não foi atualizada. Tente atualizar novamente.
				</p>
			)}
		</section>
	);
}
