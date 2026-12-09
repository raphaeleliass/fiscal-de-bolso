import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";

// Mirrors the loaded page (month header, breakdown, day group) so nothing
// jumps when the expenses arrive.
export function LedgerSkeleton() {
	return (
		<div role="status" className="flex flex-col gap-6 sm:gap-8">
			<span className="sr-only">Carregando despesas</span>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div className="flex flex-col gap-3">
					<Skeleton className="h-9 w-64" />
					<Skeleton className="h-4 w-40" />
				</div>
				<Skeleton className="h-10 w-48" />
			</div>
			<div className="flex flex-col gap-3">
				{[72, 48, 30].map((barWidth) => (
					<div key={barWidth} className="flex items-center gap-4">
						<Skeleton className="h-4 w-28" />
						<Skeleton className="h-1.5" style={{ width: `${barWidth}%` }} />
					</div>
				))}
			</div>
			<div className="flex flex-col gap-1">
				<Skeleton className="h-8 w-full" />
				{Array.from({ length: 4 }, (_, rowIndex) => (
					<Skeleton key={rowIndex} className="h-11 w-full opacity-60" />
				))}
			</div>
		</div>
	);
}
