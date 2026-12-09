import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { LoadState } from "@/components/load-state";
import { buttonVariants } from "@/components/ui/button";
import {
	type CurrentAccount,
	isApprovedAdmin,
	type TelegramLink,
} from "@/lib/account";
import { useResource } from "@/lib/api";
import { useAction } from "@/lib/use-action";
import { AdminSection } from "./-admin/admin-section";
import type { Member, WaitlistEntry } from "./-admin/admin-types";
import { InviteForm } from "./-admin/invite-form";
import { MemberRequests } from "./-admin/member-requests";
import { TelegramLinkRequests } from "./-admin/telegram-link-requests";
import { WaitlistEntries } from "./-admin/waitlist-entries";
import { AreaNav } from "./-shared/area-nav";

export const Route = createFileRoute("/_auth/admin")({
	component: AdminPage,
	head: () => ({ meta: [{ title: "Administração — Fiscal de Bolso" }] }),
});

function AdminPage() {
	const account = useResource<CurrentAccount>("/api/access/me");

	return (
		<main
			id="conteudo"
			className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-5 sm:gap-8 sm:px-8 sm:py-8"
		>
			{account.data === undefined ? (
				<LoadState resource={account} skeletonRows={3} />
			) : isApprovedAdmin(account.data) ? (
				<>
					<AreaNav
						isAdmin
						isTelegramConnected={account.data.telegram?.status === "approved"}
					/>
					<AdminWorkspace />
				</>
			) : (
				<section className="flex flex-col items-start gap-4">
					<h1 className="font-heading text-2xl font-semibold tracking-tight">
						Área restrita
					</h1>
					<p className="max-w-prose">
						Esta área é só para administradores do Fiscal de Bolso.
					</p>
					<Link
						to="/dashboard"
						className={buttonVariants({ size: "lg", variant: "outline" })}
					>
						Ir para suas despesas
					</Link>
				</section>
			)}
		</main>
	);
}

function AdminWorkspace() {
	const members = useResource<Member[]>("/api/admin/users");
	const links = useResource<TelegramLink[]>("/api/admin/telegram-links");
	const waitlist = useResource<WaitlistEntry[]>("/api/admin/waitlist");
	const action = useAction();
	const [inviteEmail, setInviteEmail] = useState("");
	const inviteEmailInputRef = useRef<HTMLInputElement>(null);

	const pendingMemberCount =
		members.data?.filter(({ status }) => status === "pending").length ?? 0;
	const pendingLinkCount =
		links.data?.filter(({ status }) => status === "confirmed").length ?? 0;
	const pendingTotal = pendingMemberCount + pendingLinkCount;
	const hasLoadedQueues =
		members.data !== undefined && links.data !== undefined;

	function handlePrepareInvite(email: string) {
		setInviteEmail(email);
		inviteEmailInputRef.current?.focus();
		inviteEmailInputRef.current?.scrollIntoView({ block: "center" });
	}

	return (
		<>
			<header className="flex flex-col gap-2">
				<h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
					Administração
				</h1>
				{hasLoadedQueues && (
					<p role="status" className="text-muted-foreground text-sm">
						{pendingTotal === 0
							? "Nada aguardando você."
							: [
									pendingMemberCount &&
										`${pendingMemberCount} ${pendingMemberCount === 1 ? "solicitação de acesso" : "solicitações de acesso"}`,
									pendingLinkCount &&
										`${pendingLinkCount} ${pendingLinkCount === 1 ? "vínculo do Telegram" : "vínculos do Telegram"}`,
								]
									.filter(Boolean)
									.join(" e ")
									.concat(" aguardando você.")}
					</p>
				)}
			</header>

			<MemberRequests
				members={members}
				action={action}
				onAccessRevoked={() => void links.reload()}
			/>
			<TelegramLinkRequests links={links} action={action} />
			<AdminSection
				id="admin-invites"
				title="Convites"
				summary="O convite chega por e-mail e vale por 48 horas."
			>
				<InviteForm
					email={inviteEmail}
					onEmailChange={setInviteEmail}
					emailInputRef={inviteEmailInputRef}
					action={action}
				/>
			</AdminSection>
			<AdminSection
				id="admin-waitlist"
				title="Lista de espera"
				summary={
					waitlist.data &&
					(waitlist.data.length === 1
						? "1 inscrição"
						: `${waitlist.data.length} inscrições`)
				}
			>
				<WaitlistEntries
					waitlist={waitlist}
					onPrepareInvite={handlePrepareInvite}
				/>
			</AdminSection>
		</>
	);
}
