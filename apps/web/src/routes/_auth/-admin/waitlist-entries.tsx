import type { UseQueryResult } from "@tanstack/react-query";
import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import { shortDate, type WaitlistEntry } from "./admin-types";

type WaitlistEntriesProps = {
	waitlist: UseQueryResult<WaitlistEntry[]>;
	onPrepareInvite: (email: string) => void;
};

export function WaitlistEntries({
	waitlist,
	onPrepareInvite,
}: WaitlistEntriesProps) {
	return (
		<>
			<LoadState query={waitlist} skeletonRows={2} />
			{waitlist.data?.length === 0 && (
				<p className="text-muted-foreground text-sm">
					Nenhuma inscrição na lista de espera.
				</p>
			)}
			{!!waitlist.data?.length && (
				<ul className="border-border divide-border divide-y border-y">
					{waitlist.data.map((entry) => (
						<li
							key={entry.email}
							className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-2 text-sm"
						>
							<div className="flex min-w-0 flex-col gap-0.5 wrap-anywhere">
								<p>{entry.email}</p>
								<time
									className="text-muted-foreground text-xs"
									dateTime={entry.createdAt}
								>
									Inscrição em {shortDate.format(new Date(entry.createdAt))}
								</time>
							</div>
							<Button
								size="lg"
								variant="ghost"
								aria-label={`Preparar convite para ${entry.email}`}
								onClick={() => onPrepareInvite(entry.email)}
							>
								Convidar
							</Button>
						</li>
					))}
				</ul>
			)}
		</>
	);
}
