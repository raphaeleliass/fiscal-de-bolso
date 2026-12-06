import { type Expense, formatCurrency, summarizeMonth } from "./expense";

type MonthSummaryProps = { expenses: Expense[] };

export function MonthSummary({ expenses }: MonthSummaryProps) {
	const { monthName, totalCents, expenseCount } = summarizeMonth(expenses);
	if (expenseCount === 0)
		return (
			<p className="text-muted-foreground text-sm">
				Nenhuma despesa em {monthName} ainda.
			</p>
		);
	return (
		<p className="flex flex-col gap-1 sm:items-end">
			<span className="text-muted-foreground text-sm first-letter:uppercase">
				{monthName} até agora ·{" "}
				{expenseCount === 1 ? "1 lançamento" : `${expenseCount} lançamentos`}
			</span>
			<span className="font-heading text-2xl font-semibold tabular-nums sm:text-3xl">
				{formatCurrency(totalCents)}
			</span>
		</p>
	);
}
