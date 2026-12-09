import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "./expense";
import {
	countLabel,
	formatMonthYear,
	type MonthKey,
	uncategorizedLabel,
} from "./month";

type MonthHeaderProps = {
	monthKey: MonthKey;
	isCurrentMonth: boolean;
	canGoBack: boolean;
	totalCents: number;
	expenseCount: number;
	uncategorizedCount: number;
	isUncategorizedFiltered: boolean;
	onMonthChange: (monthOffset: number) => void;
	onShowUncategorized: () => void;
};

// The month is the page's subject, so it is the heading; the total is the
// figure the page exists to answer, so it gets the largest type.
export function MonthHeader({
	monthKey,
	isCurrentMonth,
	canGoBack,
	totalCents,
	expenseCount,
	uncategorizedCount,
	isUncategorizedFiltered,
	onMonthChange,
	onShowUncategorized,
}: MonthHeaderProps) {
	return (
		<header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
			<div className="flex flex-col gap-1">
				<div className="-ml-3 flex items-center">
					<Button
						variant="ghost"
						size="icon-lg"
						aria-label="Mês anterior"
						aria-keyshortcuts="ArrowLeft"
						title="Mês anterior (←)"
						disabled={!canGoBack}
						onClick={() => onMonthChange(-1)}
					>
						<RiArrowLeftSLine aria-hidden="true" className="size-5" />
					</Button>
					<h1
						aria-live="polite"
						className="font-heading min-w-0 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
					>
						{formatMonthYear(monthKey)}
					</h1>
					<Button
						variant="ghost"
						size="icon-lg"
						aria-label="Próximo mês"
						aria-keyshortcuts="ArrowRight"
						title="Próximo mês (→)"
						disabled={isCurrentMonth}
						onClick={() => onMonthChange(1)}
					>
						<RiArrowRightSLine aria-hidden="true" className="size-5" />
					</Button>
				</div>
				<p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
					<span>
						{/* A past month needs no label; only the open one is partial. */}
						{isCurrentMonth && "Até agora · "}
						{countLabel(expenseCount, "lançamento", "lançamentos")}
					</span>
					{uncategorizedCount > 0 && (
						// On phones the link takes its own line, with no separator to strand.
						<span className="inline-flex items-center gap-x-2 max-sm:w-full">
							<span aria-hidden="true" className="max-sm:hidden">
								·
							</span>
							<button
								type="button"
								aria-pressed={isUncategorizedFiltered}
								onClick={onShowUncategorized}
								className="text-foreground decoration-muted-foreground hover:decoration-foreground focus-visible:outline-ring aria-pressed:decoration-foreground inline-flex min-h-11 items-center underline decoration-dashed underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:decoration-solid"
							>
								{countLabel(
									uncategorizedCount,
									uncategorizedLabel.toLowerCase(),
									uncategorizedLabel.toLowerCase(),
								)}
							</button>
						</span>
					)}
				</p>
			</div>
			<p className="font-heading text-3xl font-semibold tabular-nums sm:text-right sm:text-4xl">
				<span className="sr-only">Total do mês: </span>
				{formatCurrency(totalCents)}
			</p>
		</header>
	);
}
