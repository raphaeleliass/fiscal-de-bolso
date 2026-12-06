import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import {
	type TelegramLink,
	telegramIdentity,
	telegramStatusLabel,
} from "@/lib/account";
import { api, type Resource } from "@/lib/api";
import type { useAction } from "@/lib/use-action";
import { AdminSection } from "./admin-section";

type TelegramLinkRequestsProps = {
	links: Resource<TelegramLink[]>;
	action: ReturnType<typeof useAction>;
};

export function TelegramLinkRequests({
	links,
	action,
}: TelegramLinkRequestsProps) {
	const pendingCount =
		links.data?.filter(({ status }) => status === "confirmed").length ?? 0;
	const sortedLinks = links.data
		?.slice()
		.sort(
			(first, second) =>
				Number(second.status === "confirmed") -
					Number(first.status === "confirmed") ||
				first.email.localeCompare(second.email, "pt-BR"),
		);

	function decide(link: TelegramLink, status: "approved" | "rejected") {
		const identity = telegramIdentity(link) ?? link.email;
		if (
			status === "rejected" &&
			!window.confirm(
				`Recusar o vínculo de ${identity}? A pessoa precisará iniciar uma nova solicitação.`,
			)
		)
			return;
		void action.run(
			`link-${link.id}`,
			() =>
				api(`/api/admin/telegram-links/${link.id}/status`, {
					method: "POST",
					body: JSON.stringify({ status }),
				}),
			status === "approved" ? "Vínculo aprovado." : "Vínculo recusado.",
			() => {
				links.setData((items) =>
					items?.map((item) =>
						item.id === link.id ? { ...item, status } : item,
					),
				);
			},
		);
	}

	return (
		<AdminSection
			id="admin-telegram-links"
			title="Vínculos do Telegram"
			summary={
				sortedLinks &&
				(pendingCount
					? `${pendingCount} aguardando aprovação`
					: "Nenhum vínculo pendente.")
			}
		>
			<LoadState resource={links} skeletonRows={2} />
			{sortedLinks?.length === 0 && (
				<p className="text-muted-foreground text-sm">
					Ninguém conectou o Telegram ainda.
				</p>
			)}
			{sortedLinks && sortedLinks.length > 0 && (
				<ul className="border-border divide-border divide-y border-y">
					{sortedLinks.map((link) => {
						const identity = telegramIdentity(link);
						return (
							<li key={link.id} className="flex flex-col gap-2 py-3">
								<div className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
									<div className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
										<p className="font-semibold">{identity ?? link.email}</p>
										<p className="text-muted-foreground text-xs">
											{identity && `${link.email} · `}
											<span
												className={
													link.status === "confirmed"
														? "text-foreground font-semibold"
														: undefined
												}
											>
												{telegramStatusLabel[link.status]}
											</span>
										</p>
									</div>
									{link.status === "confirmed" && (
										<div className="flex flex-wrap gap-2">
											<Button
												size="lg"
												disabled={!!action.busy}
												aria-label={`Aprovar vínculo de ${identity ?? link.email}`}
												onClick={() => decide(link, "approved")}
											>
												Aprovar
											</Button>
											<Button
												size="lg"
												variant="outline"
												disabled={!!action.busy}
												aria-label={`Recusar vínculo de ${identity ?? link.email}`}
												onClick={() => decide(link, "rejected")}
											>
												Recusar
											</Button>
										</div>
									)}
								</div>
								{action.feedback(`link-${link.id}`)}
							</li>
						);
					})}
				</ul>
			)}
		</AdminSection>
	);
}
