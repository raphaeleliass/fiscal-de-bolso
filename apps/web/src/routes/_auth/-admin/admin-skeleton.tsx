import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";

const sectionRowCounts = [2, 2, 1];

// Mirrors the admin page: heading, then sections split like AdminSection
// (title on the left, rows on the right on wide screens).
export function AdminSkeleton() {
	return (
		<div role="status" className="flex flex-col gap-6 sm:gap-8">
			<span className="sr-only">Carregando administração</span>
			<div className="flex flex-col gap-2">
				<Skeleton className="h-8 w-48 sm:h-9" />
				<Skeleton className="h-4 w-40" />
			</div>
			{sectionRowCounts.map((rowCount, sectionIndex) => (
				<div
					key={sectionIndex}
					className="border-border flex flex-col gap-4 border-t pt-6 lg:grid lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:gap-10"
				>
					<div className="flex flex-col gap-2">
						<Skeleton className="h-6 w-36" />
						<Skeleton className="h-4 w-24" />
					</div>
					<div className="flex flex-col gap-2">
						{Array.from({ length: rowCount }, (_, rowIndex) => (
							<Skeleton key={rowIndex} className="h-11 w-full" />
						))}
					</div>
				</div>
			))}
		</div>
	);
}
