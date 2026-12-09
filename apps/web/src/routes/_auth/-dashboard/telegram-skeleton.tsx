import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";

// Mirrors the Telegram page (heading, then the connection card with its
// status list and action) so nothing jumps when the account arrives.
export function TelegramSkeleton() {
	return (
		<div role="status" className="flex flex-col gap-6 sm:gap-8">
			<span className="sr-only">Carregando conexão com o Telegram</span>
			<div className="flex flex-col gap-2">
				<Skeleton className="h-8 w-36 sm:h-9" />
				<Skeleton className="h-4 w-full max-w-sm" />
			</div>
			<div className="border-border flex max-w-2xl flex-col gap-4 border p-5 sm:p-6">
				<div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
					<Skeleton className="h-4 w-16" />
					<Skeleton className="h-4 w-28" />
				</div>
				<Skeleton className="h-4 w-full max-w-md" />
				<Skeleton className="h-11 w-48" />
			</div>
		</div>
	);
}
