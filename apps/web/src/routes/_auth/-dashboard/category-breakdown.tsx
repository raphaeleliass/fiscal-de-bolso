import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "./expense";
import { type CategoryTotal, uncategorizedLabel } from "./month";
import { useMediaQuery } from "./use-media-query";

type CategoryBreakdownProps = {
	totals: CategoryTotal[];
	monthTotalCents: number;
	/** The `categoria` URL value, if a category is filtered. */
	selectedCategory?: string;
	onSelectCategory: (category: string | undefined) => void;
};

const percentFormat = new Intl.NumberFormat("pt-BR", {
	style: "percent",
	maximumFractionDigits: 0,
});

// A small category rounds to "0%", which reads as nothing spent.
function formatShare(share: number) {
	return share > 0 && share < 0.005 ? "<1%" : percentFormat.format(share);
}

/**
 * Where the month's money went, and the way to narrow the ledger to one
 * category. Bars are one neutral tone: the amounts carry the meaning.
 */
export function CategoryBreakdown({
	totals,
	monthTotalCents,
	selectedCategory,
	onSelectCategory,
}: CategoryBreakdownProps) {
	const isWideScreen = useMediaQuery("(min-width: 640px)");
	const [isExpanded, setIsExpanded] = useState(false);
	// Phones keep the list short so the ledger starts near the top.
	const collapsedCount = isWideScreen ? 6 : 2;
	const largestTotal = totals[0]?.totalCents ?? 0;
	const isCollapsed = !isExpanded && totals.length > collapsedCount + 1;
	const selectedTotal = totals.find(
		(total) => (total.category ?? uncategorizedLabel) === selectedCategory,
	);
	const collapsedTotals = totals.slice(0, collapsedCount);
	// A filtered category stays visible even when it ranks below the cut.
	const visibleTotals = !isCollapsed
		? totals
		: selectedTotal && !collapsedTotals.includes(selectedTotal)
			? [...collapsedTotals, selectedTotal]
			: collapsedTotals;
	const hiddenCount = totals.length - visibleTotals.length;

	if (totals.length === 0) return null;

	return (
		<section
			aria-labelledby="category-breakdown-title"
			className="flex flex-col gap-1"
		>
			<h2
				id="category-breakdown-title"
				className="text-muted-foreground px-1 text-xs"
			>
				Por categoria
				<span aria-hidden="true"> · </span>
				<span className="sr-only">, </span>
				escolha uma para filtrar
			</h2>
			<ul className="flex flex-col">
				{visibleTotals.map((total) => {
					const filterValue = total.category ?? uncategorizedLabel;
					const isSelected = selectedCategory === filterValue;
					// Dim only against a selection that is on screen; a filter this
					// month has no entries for would otherwise grey out every row.
					const isDimmed = selectedTotal !== undefined && !isSelected;
					const share = monthTotalCents
						? total.totalCents / monthTotalCents
						: 0;
					return (
						<li key={filterValue}>
							<button
								type="button"
								aria-pressed={isSelected}
								onClick={() =>
									onSelectCategory(isSelected ? undefined : filterValue)
								}
								className={cn(
									"group hover:bg-muted/50 focus-visible:outline-foreground grid min-h-11 w-full grid-cols-[minmax(0,1fr)_3rem_minmax(6rem,auto)] items-center gap-x-3 px-1 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 sm:min-h-9 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_3rem_8.5rem] sm:gap-x-4",
									// The rule on the left sets the selection apart from hover.
									isSelected &&
										"bg-muted shadow-[inset_3px_0_0_var(--color-foreground)]",
									isDimmed && "text-muted-foreground",
								)}
							>
								<span
									className={cn(
										"truncate",
										total.category === null && "italic",
										isSelected && "font-semibold",
									)}
								>
									{total.category ?? uncategorizedLabel}
								</span>
								<span
									aria-hidden="true"
									className="bg-muted hidden h-1.5 sm:block"
								>
									<span
										className={cn(
											"bg-foreground/70 group-hover:bg-foreground block h-full",
											isDimmed && "bg-foreground/25",
										)}
										style={{
											width: `${Math.max(
												(total.totalCents / largestTotal) * 100,
												1,
											)}%`,
										}}
									/>
								</span>
								<span className="text-muted-foreground text-right text-xs tabular-nums">
									{formatShare(share)}
								</span>
								<span className="text-right font-medium tabular-nums">
									{formatCurrency(total.totalCents)}
								</span>
							</button>
						</li>
					);
				})}
			</ul>
			{hiddenCount > 0 || isExpanded ? (
				<button
					type="button"
					aria-expanded={isExpanded}
					onClick={() => setIsExpanded(!isExpanded)}
					className="text-muted-foreground hover:text-foreground focus-visible:outline-foreground min-h-11 self-start px-1 text-sm underline underline-offset-4 focus-visible:outline-2 sm:min-h-9"
				>
					{isExpanded
						? "Mostrar menos"
						: `+${hiddenCount} ${hiddenCount === 1 ? "categoria" : "categorias"}`}
				</button>
			) : null}
		</section>
	);
}
