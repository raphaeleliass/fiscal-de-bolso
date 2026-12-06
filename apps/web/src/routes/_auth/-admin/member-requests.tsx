import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import { api, type Resource } from "@/lib/api";
import type { useAction } from "@/lib/use-action";
import { AdminSection } from "./admin-section";
import { accessStatusLabel, type Member } from "./admin-types";

type MemberRequestsProps = {
	members: Resource<Member[]>;
	action: ReturnType<typeof useAction>;
	onAccessRevoked: () => void;
};

export function MemberRequests({
	members,
	action,
	onAccessRevoked,
}: MemberRequestsProps) {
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

	function decide(member: Member, status: "approved" | "rejected") {
		if (status === "rejected") {
			const question =
				member.status === "approved"
					? `Revogar o acesso de ${member.name}? O vínculo com o Telegram será removido.`
					: `Recusar a solicitação de acesso de ${member.name}?`;
			if (!window.confirm(question)) return;
		}
		void action.run(
			`member-${member.id}`,
			() =>
				api(`/api/admin/users/${member.id}/status`, {
					method: "POST",
					body: JSON.stringify({ status, expectedStatus: member.status }),
				}).catch((error) => {
					void members.reload();
					throw error;
				}),
			status === "approved"
				? "Acesso aprovado."
				: member.status === "approved"
					? "Acesso revogado."
					: "Solicitação recusada.",
			() => {
				members.setData((items) =>
					items?.map((item) =>
						item.id === member.id ? { ...item, status } : item,
					),
				);
				if (status === "rejected") onAccessRevoked();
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
			<LoadState resource={members} skeletonRows={2} />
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
												disabled={!!action.busy}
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
												disabled={!!action.busy}
												aria-label={`${member.status === "approved" ? "Revogar" : "Recusar"} acesso de ${member.name}`}
												onClick={() => decide(member, "rejected")}
											>
												{member.status === "approved" ? "Revogar" : "Recusar"}
											</Button>
										)}
									</div>
								)}
							</div>
							{action.feedback(`member-${member.id}`)}
						</li>
					))}
				</ul>
			)}
		</AdminSection>
	);
}
