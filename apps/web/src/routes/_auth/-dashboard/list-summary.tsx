import { RiCloseLine } from "@remixicon/react";
import { formatCurrency } from "./expense";
import { countLabel } from "./month";

type ListSummaryProps = {
	/** "12 resultados em todos os meses" or "Alimentação · 12 lançamentos". */
	label: string;
	/** Left out when there is nothing to add up. */
	totalCents?: number;
	clearLabel: string;
	onClear: () => void;
};

/** States what the list is showing when it isn't simply the whole month,
 * with the sum in the amount column so it reads against the rows below. */
export function ListSummary({
	label,
	totalCents,
	clearLabel,
	onClear,
}: ListSummaryProps) {
	return (
		<div
			role="status"
			className="border-foreground flex items-center justify-between gap-4 border-b-2 px-1 pb-2"
		>
			<p className="flex min-w-0 flex-wrap items-center gap-x-3 text-sm">
				<span className="font-semibold">{label}</span>
				<button
					type="button"
					onClick={onClear}
					className="text-muted-foreground hover:text-foreground focus-visible:outline-foreground inline-flex min-h-11 items-center gap-1 underline underline-offset-4 focus-visible:outline-2 sm:min-h-9"
				>
					<RiCloseLine aria-hidden="true" className="size-4" />
					{clearLabel}
				</button>
			</p>
			{totalCents !== undefined && (
				<p className="shrink-0 text-right text-sm font-semibold tabular-nums">
					{formatCurrency(totalCents)}
				</p>
			)}
		</div>
	);
}

export const resultsLabel = (count: number) =>
	`${countLabel(count, "resultado", "resultados")} em todos os meses`;

export const filteredLabel = (category: string, count: number) =>
	`${category} · ${countLabel(count, "lançamento", "lançamentos")}`;
