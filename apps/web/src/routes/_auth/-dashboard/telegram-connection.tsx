import { useEffect, useState } from "react";
import { InlineConfirm } from "@/components/inline-confirm";
import { Button, buttonVariants } from "@/components/ui/button";
import { telegramIdentity, telegramStatusLabel } from "@/lib/account";
import { useAccountQuery } from "@/lib/account-query";
import { useStatusNotice } from "@/lib/status-notice";
import { cn } from "@/lib/utils";
import { BotMessageGuide } from "./bot-message-guide";
import {
	useConfirmTelegramLink,
	useCreateTelegramLink,
	useUnlinkTelegram,
} from "./telegram-queries";
import { useTelegramStartLink } from "./use-telegram-start-link";

const expiryTimeFormat = new Intl.DateTimeFormat("pt-BR", {
	hour: "2-digit",
	minute: "2-digit",
});

// Every action button fills the width on phones, where they stack.
const actionClassName = "w-full sm:w-auto";

type PendingConfirmation = "regenerate" | "unlink" | null;

// The connection is a handshake: create a link, open it in Telegram, confirm
// the account shown here, then wait for an admin to approve it.
export function TelegramConnection() {
	const account = useAccountQuery();
	const notice = useStatusNotice();
	const createLink = useCreateTelegramLink();
	const confirmLink = useConfirmTelegramLink();
	const unlinkTelegram = useUnlinkTelegram();
	const { startLink, saveStartLink, clearStartLink } = useTelegramStartLink(
		account.data?.user.id,
	);
	const [pendingConfirmation, setPendingConfirmation] =
		useState<PendingConfirmation>(null);
	const [now, setNow] = useState(Date.now);
	const current = account.data;
	const link = current?.telegram;
	const status = link?.status;
	const isExpirable =
		status === "pending" || status === "awaiting_confirmation";
	const expiresAt =
		isExpirable && link?.expiresAt ? Date.parse(link.expiresAt) : undefined;
	const isExpired = expiresAt !== undefined && expiresAt <= now;
	const identity = link && telegramIdentity(link);

	useEffect(() => {
		if (expiresAt === undefined || !Number.isFinite(expiresAt)) return;
		const timer = window.setTimeout(
			() => setNow(Date.now()),
			Math.max(0, expiresAt - Date.now()),
		);
		return () => window.clearTimeout(timer);
	}, [expiresAt]);

	// Once the bot has seen the link, it has done its job.
	useEffect(() => {
		if (
			status === "awaiting_confirmation" ||
			status === "confirmed" ||
			status === "approved"
		)
			clearStartLink();
	}, [status, clearStartLink]);

	const isApproved = status === "approved";
	const isWaiting =
		!isExpired &&
		(status === "pending" ||
			status === "awaiting_confirmation" ||
			status === "confirmed");
	const canOpenStartLink = !isExpired && status === "pending" && startLink;
	const canGenerate =
		!link || isExpired || status === "pending" || status === "rejected";
	const canConfirm = !isExpired && status === "awaiting_confirmation";
	const isBusy =
		createLink.isPending || confirmLink.isPending || unlinkTelegram.isPending;

	function showError(error: Error) {
		notice.show("telegram", error.message);
	}

	function generateLink() {
		setPendingConfirmation(null);
		notice.clear();
		createLink.mutate(undefined, {
			onSuccess: ({ url }) => {
				saveStartLink(url);
				notice.show(
					"telegram",
					"Link criado. Abra o Telegram para iniciar a conexão.",
				);
			},
			onError: showError,
		});
	}

	function handleGenerateClick() {
		// Replacing a link the person can still open deserves a second look;
		// one this tab no longer has can be replaced directly.
		if (canOpenStartLink) setPendingConfirmation("regenerate");
		else generateLink();
	}

	function confirmAccount() {
		if (!link) return;
		notice.clear();
		confirmLink.mutate(link, {
			onSuccess: () =>
				notice.show("telegram", "Conta confirmada. Aguarde a aprovação."),
			onError: showError,
		});
	}

	function unlink() {
		setPendingConfirmation(null);
		notice.clear();
		unlinkTelegram.mutate(undefined, {
			onSuccess: () => {
				clearStartLink();
				notice.show("telegram", "Telegram desvinculado.");
			},
			onError: showError,
		});
	}

	return (
		<section
			aria-label="Conexão com o Telegram"
			className="border-border flex max-w-2xl flex-col gap-4 border p-5 sm:p-6"
		>
			<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
				<dt className="text-muted-foreground">Situação</dt>
				<dd className="font-semibold wrap-anywhere">
					{/* A role on the dd itself would break the list's semantics. */}
					<span role="status">
						{isExpired
							? "Link expirado"
							: link
								? telegramStatusLabel[link.status]
								: "Não conectado"}
					</span>
				</dd>
				{identity && (
					<>
						<dt className="text-muted-foreground">Conta</dt>
						<dd className="wrap-anywhere">{identity}</dd>
					</>
				)}
				{expiresAt !== undefined && !isExpired && (
					<>
						<dt className="text-muted-foreground">Link válido</dt>
						<dd className="tabular-nums">
							até às {expiryTimeFormat.format(expiresAt)}
						</dd>
					</>
				)}
			</dl>
			{isApproved ? (
				<BotMessageGuide />
			) : isExpired ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Gere outro link para reiniciar a conexão.
				</p>
			) : canConfirm ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Confira se a conta acima é a sua e confirme. Depois, um administrador
					aprova a conexão.
				</p>
			) : status === "confirmed" ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Aguardando um administrador aprovar a conexão. Esta página se atualiza
					quando você voltar a ela; não é preciso fazer mais nada.
				</p>
			) : status === "rejected" ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Um administrador recusou esta conexão. Se não souber o motivo, fale
					com quem administra o Fiscal de Bolso antes de gerar um novo link.
				</p>
			) : !link ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Crie um link, abra o Telegram e toque em Iniciar. Depois, volte aqui
					para confirmar a conta. O link vale por 15 minutos.
				</p>
			) : canOpenStartLink ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Abra o Telegram, toque em Iniciar e volte ao painel para confirmar a
					conta.
				</p>
			) : (
				// The link was created on another device, or this tab lost it.
				<p className="text-muted-foreground max-w-prose text-sm">
					Abra o link no aparelho em que você o criou, ou gere outro aqui.
				</p>
			)}

			{pendingConfirmation === "regenerate" ? (
				<InlineConfirm
					question="O link atual deixa de valer. Gerar outro?"
					confirmLabel="Gerar outro"
					cancelLabel="Manter o atual"
					isBusy={isBusy}
					onConfirm={generateLink}
					onCancel={() => setPendingConfirmation(null)}
				/>
			) : (
				<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
					{isApproved && current?.telegramBotUrl && (
						<a
							href={current.telegramBotUrl}
							className={cn(buttonVariants({ size: "lg" }), actionClassName)}
							target="_blank"
							rel="noreferrer"
						>
							Abrir bot
						</a>
					)}
					{canOpenStartLink && (
						<a
							href={startLink}
							target="_blank"
							rel="noreferrer"
							className={cn(buttonVariants({ size: "lg" }), actionClassName)}
						>
							Abrir Telegram
						</a>
					)}
					{canConfirm && (
						<Button
							size="lg"
							disabled={isBusy}
							className={actionClassName}
							onClick={confirmAccount}
						>
							Confirmar este Telegram
						</Button>
					)}
					{canGenerate && (
						<Button
							size="lg"
							variant={canOpenStartLink ? "outline" : "default"}
							disabled={isBusy}
							className={actionClassName}
							onClick={handleGenerateClick}
						>
							{link ? "Gerar novo link" : "Criar link do Telegram"}
						</Button>
					)}
					{/* Only a wait can change on its own; otherwise there is nothing to refresh. */}
					{isWaiting && (
						<Button
							size="lg"
							variant="outline"
							disabled={account.isFetching || isBusy}
							className={actionClassName}
							onClick={() => void account.refetch()}
						>
							{account.isFetching ? "Atualizando…" : "Atualizar conexão"}
						</Button>
					)}
				</div>
			)}
			{notice.feedback("telegram", isBusy)}
			{account.error && (
				<p className="text-muted-foreground text-sm" role="status">
					A conexão não foi atualizada. Tente atualizar novamente.
				</p>
			)}

			{link && (
				<div className="border-border border-t pt-4">
					{pendingConfirmation === "unlink" ? (
						<InlineConfirm
							tone="destructive"
							question={
								isApproved
									? `Desvincular ${identity || "a conta do Telegram"}? Novas despesas deixarão de ser registradas pelo bot.`
									: `Cancelar a conexão${identity ? ` de ${identity}` : " com o Telegram"}? A solicitação atual será encerrada.`
							}
							confirmLabel={isApproved ? "Desvincular" : "Cancelar conexão"}
							busyLabel={isApproved ? "Desvinculando…" : "Cancelando…"}
							cancelLabel="Manter"
							isBusy={isBusy}
							onConfirm={unlink}
							onCancel={() => setPendingConfirmation(null)}
						/>
					) : (
						<Button
							variant="ghost"
							size="lg"
							disabled={isBusy}
							className="text-destructive px-0 hover:bg-transparent hover:underline"
							onClick={() => setPendingConfirmation("unlink")}
						>
							{/* Nothing is linked until approval: before it, this cancels. */}
							{isApproved ? "Desvincular Telegram" : "Cancelar conexão"}
						</Button>
					)}
				</div>
			)}
		</section>
	);
}
