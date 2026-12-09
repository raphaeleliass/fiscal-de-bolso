import { type UseQueryResult, useIsMutating } from "@tanstack/react-query";
import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import type { StatusNotice } from "@/lib/status-notice";
import { type Decision, useDecideMember } from "./admin-queries";
import { AdminSection } from "./admin-section";
import { accessStatusLabel, type Member } from "./admin-types";

type MemberRequestsProps = {
	members: UseQueryResult<Member[]>;
	notice: StatusNotice;
};

export function MemberRequests({ members, notice }: MemberRequestsProps) {
	const decideMember = useDecideMember();
	// One decision at a time across the admin area, as before.
	const isAnyActionRunning = useIsMutating() > 0;
	const pendingCount =
		members.data?.filter(({ status }) => status === "pending").length ?? 0;
	const sortedMembers = members.data
		?.slice()
		.sort(
			(first, second) =>
				Number(second.status === "pending") -
					Number(first.status === "pending") ||
				first.name.localeCompare(second.name, "pt-BR"),
		);

	function decide(member: Member, status: Decision) {
		if (status === "rejected") {
			const question =
				member.status === "approved"
					? `Revogar o acesso de ${member.name}? O vínculo com o Telegram será removido.`
					: `Recusar a solicitação de acesso de ${member.name}?`;
			if (!window.confirm(question)) return;
		}
		const noticeKey = `member-${member.id}`;
		notice.clear();
		decideMember.mutate(
			{ member, status },
			{
				onSuccess: () =>
					notice.show(
						noticeKey,
						status === "approved"
							? "Acesso aprovado."
							: member.status === "approved"
								? "Acesso revogado."
								: "Solicitação recusada.",
					),
				onError: (error) => notice.show(noticeKey, error.message),
			},
		);
	}

	return (
		<AdminSection
			id="admin-members"
			title="Membros"
			summary={
				sortedMembers &&
				(pendingCount
					? `${pendingCount} aguardando aprovação`
					: "Nenhuma solicitação pendente.")
			}
		>
			<LoadState query={members} skeletonRows={2} />
			{sortedMembers && sortedMembers.length > 0 && (
				<ul className="border-border divide-border divide-y border-y">
					{sortedMembers.map((member) => (
						<li key={member.id} className="flex flex-col gap-2 py-3">
							<div className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
								<div className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
									<p className="font-semibold">{member.name}</p>
									<p className="text-muted-foreground text-xs">
										{member.email}
										{" · "}
										<span
											className={
												member.status === "pending"
													? "text-foreground font-semibold"
													: undefined
											}
										>
											{member.role === "admin"
												? "Administrador"
												: accessStatusLabel[member.status]}
										</span>
									</p>
								</div>
								{member.role !== "admin" && (
									<div className="flex flex-wrap gap-2">
										{member.status !== "approved" && (
											<Button
												size="lg"
												variant={
													member.status === "pending" ? "default" : "outline"
												}
												disabled={isAnyActionRunning}
												aria-label={`Aprovar acesso de ${member.name}`}
												onClick={() => decide(member, "approved")}
											>
												Aprovar
											</Button>
										)}
										{member.status !== "rejected" && (
											<Button
												size="lg"
												variant={
													member.status === "pending" ? "outline" : "ghost"
												}
												disabled={isAnyActionRunning}
												aria-label={`${member.status === "approved" ? "Revogar" : "Recusar"} acesso de ${member.name}`}
												onClick={() => decide(member, "rejected")}
											>
												{member.status === "approved" ? "Revogar" : "Recusar"}
											</Button>
										)}
									</div>
								)}
							</div>
							{notice.feedback(
								`member-${member.id}`,
								decideMember.isPending &&
									decideMember.variables?.member.id === member.id,
							)}
						</li>
					))}
				</ul>
			)}
		</AdminSection>
	);
}
