import {
	type Expense,
	type ExpenseDay,
	formatCurrency,
	formatTime,
} from "./expense";

type ExpenseLedgerProps = {
	days: ExpenseDay[];
	visibleCount: number;
	onOpenExpense: (expense: Expense) => void;
};

// Rows are buttons so the whole line opens the editor; the amount column has
// a fixed width so long descriptions never push values out of alignment.
export function ExpenseLedger({
	days,
	visibleCount,
	onOpenExpense,
}: ExpenseLedgerProps) {
	let remainingRows = visibleCount;
	return (
		<div className="flex flex-col">
			{days.map((day) => {
				if (remainingRows <= 0) return null;
				const dayExpenses = day.expenses.slice(0, remainingRows);
				remainingRows -= dayExpenses.length;
				return (
					<section
						key={day.dayKey}
						aria-labelledby={`day-${day.dayKey}`}
						className="flex flex-col"
					>
						<h2
							id={`day-${day.dayKey}`}
							className="bg-background border-border sticky top-0 z-10 flex items-baseline justify-between gap-4 border-b px-1 py-2"
						>
							<span className="font-heading text-muted-foreground text-xs font-medium tracking-widest uppercase">
								{day.label}
							</span>
							<span className="text-muted-foreground text-sm tabular-nums">
								<span className="sr-only">Total do dia: </span>
								{formatCurrency(day.totalCents)}
							</span>
						</h2>
						<ul className="divide-border divide-y">
							{dayExpenses.map((expense) => (
								<li key={expense.id}>
									<LedgerRow expense={expense} onOpen={onOpenExpense} />
								</li>
							))}
						</ul>
					</section>
				);
			})}
		</div>
	);
}

type LedgerRowProps = {
	expense: Expense;
	onOpen: (expense: Expense) => void;
};

function LedgerRow({ expense, onOpen }: LedgerRowProps) {
	return (
		<button
			type="button"
			data-expense-row={expense.id}
			onClick={() => onOpen(expense)}
			className="hover:bg-muted/60 focus-visible:outline-foreground grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 px-1 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 sm:grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,11rem)_8.5rem]"
		>
			<span className="text-muted-foreground order-3 text-xs tabular-nums sm:order-none sm:text-sm">
				<time dateTime={expense.recordedAt}>
					{formatTime(expense.recordedAt)}
				</time>
				<span className="sm:hidden">
					{" · "}
					{expense.category ?? "Sem categoria"}
				</span>
			</span>
			<span className="order-1 line-clamp-2 text-sm font-medium wrap-anywhere sm:order-none sm:truncate">
				{expense.description}
			</span>
			<span className="text-muted-foreground hidden truncate text-sm sm:block">
				{expense.category ?? "Sem categoria"}
			</span>
			<span className="order-2 text-right text-sm font-semibold tabular-nums sm:order-none">
				{formatCurrency(expense.amountCents)}
			</span>
			<span className="sr-only">. Editar despesa</span>
		</button>
	);
}
