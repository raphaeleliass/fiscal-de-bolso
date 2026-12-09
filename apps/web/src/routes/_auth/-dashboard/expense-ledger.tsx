import { RiTelegram2Line } from "@remixicon/react";
import {
	type Expense,
	type ExpenseDay,
	formatCurrency,
	formatTime,
	isRecordedByBot,
} from "./expense";
import { formatMonthYear, uncategorizedLabel } from "./month";
import { QuickCategoryButton } from "./quick-category-button";

type ExpenseLedgerProps = {
	days: ExpenseDay[];
	visibleCount: number;
	/** Search results span months, so they get a heading per month. */
	showMonthHeadings?: boolean;
	getCategorySuggestions: (expense: Expense) => string[];
	allCategories: string[];
	onOpenExpense: (expense: Expense) => void;
	onExpenseUpdated: (
		updatedExpense: Expense,
		previousCategory: string | null,
	) => void;
};

const dayMonthKey = (day: ExpenseDay) => day.dayKey.slice(0, 7);

export function ExpenseLedger({
	days,
	visibleCount,
	showMonthHeadings = false,
	getCategorySuggestions,
	allCategories,
	onOpenExpense,
	onExpenseUpdated,
}: ExpenseLedgerProps) {
	const monthTotals = new Map<string, number>();
	for (const day of days)
		monthTotals.set(
			dayMonthKey(day),
			(monthTotals.get(dayMonthKey(day)) ?? 0) + day.totalCents,
		);

	const hasBotEntries = days.some((day) => day.expenses.some(isRecordedByBot));

	let remainingRows = visibleCount;
	return (
		<div className="flex flex-col">
			{hasBotEntries && (
				// Explains the row marker once. Screen readers already hear
				// "pelo Telegram" in each row's name, so this stays visual.
				<p
					aria-hidden="true"
					className="text-muted-foreground flex items-center gap-1.5 px-1 pb-2 text-xs"
				>
					<RiTelegram2Line className="size-3.5" />
					Registrada pelo Telegram
				</p>
			)}
			{days.map((day, dayIndex) => {
				if (remainingRows <= 0) return null;
				const dayExpenses = day.expenses.slice(0, remainingRows);
				remainingRows -= dayExpenses.length;
				const monthKey = dayMonthKey(day);
				const startsMonth =
					showMonthHeadings &&
					(dayIndex === 0 || dayMonthKey(days[dayIndex - 1]) !== monthKey);
				return (
					// A plain group: a labelled section per day would add a landmark
					// for every day of the month. The h2 still serves heading navigation.
					<div key={day.dayKey} className="flex flex-col">
						{startsMonth && (
							<p
								className={`border-foreground font-heading flex items-baseline justify-between gap-4 border-b px-1 pb-2 text-sm font-semibold ${dayIndex === 0 ? "" : "pt-8"}`}
							>
								<span>{formatMonthYear(monthKey)}</span>
								<span className="tabular-nums">
									{formatCurrency(monthTotals.get(monthKey) ?? 0)}
								</span>
							</p>
						)}
						<h2
							id={`day-${day.dayKey}`}
							className="bg-background border-border sticky top-0 z-20 flex items-baseline justify-between gap-4 border-b px-1 py-2"
						>
							<span className="font-heading text-muted-foreground text-xs font-medium tracking-widest uppercase">
								{day.label}
							</span>
							{/* A one-entry day would repeat the row's own amount. */}
							{day.expenses.length > 1 && (
								<span className="text-muted-foreground text-sm tabular-nums">
									<span className="sr-only">Total do dia: </span>
									{formatCurrency(day.totalCents)}
								</span>
							)}
						</h2>
						<ul className="divide-border divide-y">
							{dayExpenses.map((expense) => (
								<LedgerRow
									key={expense.id}
									expense={expense}
									getCategorySuggestions={getCategorySuggestions}
									allCategories={allCategories}
									onOpen={onOpenExpense}
									onExpenseUpdated={onExpenseUpdated}
								/>
							))}
						</ul>
					</div>
				);
			})}
		</div>
	);
}

type LedgerRowProps = {
	expense: Expense;
	getCategorySuggestions: (expense: Expense) => string[];
	allCategories: string[];
	onOpen: (expense: Expense) => void;
	onExpenseUpdated: (
		updatedExpense: Expense,
		previousCategory: string | null,
	) => void;
};

// The whole line opens the editor through a button stretched under the
// content; the "Sem categoria" cell sits above it as its own control. The
// amount column has a fixed width so long descriptions never shift values.
function LedgerRow({
	expense,
	getCategorySuggestions,
	allCategories,
	onOpen,
	onExpenseUpdated,
}: LedgerRowProps) {
	const isFromBot = isRecordedByBot(expense);
	const time = formatTime(expense.recordedAt);
	const accessibleName = [
		expense.description,
		formatCurrency(expense.amountCents),
		expense.category ?? uncategorizedLabel.toLowerCase(),
		isFromBot ? `${time}, pelo Telegram` : time,
	].join(", ");

	return (
		<li className="has-[[data-expense-row]:hover]:bg-muted/60 relative grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 px-1 py-3 sm:min-h-11 sm:grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,11rem)_8.5rem] sm:py-2">
			<button
				type="button"
				data-expense-row={expense.id}
				aria-label={`${accessibleName}. Editar despesa`}
				title={expense.description}
				onClick={() => onOpen(expense)}
				className="focus-visible:outline-foreground absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2"
			/>
			<span
				aria-hidden="true"
				className="pointer-events-none relative order-1 line-clamp-2 text-sm font-medium wrap-anywhere sm:order-none sm:col-start-2 sm:row-start-1 sm:truncate"
			>
				{expense.description}
			</span>
			<span
				aria-hidden="true"
				className="pointer-events-none relative order-2 text-right text-sm font-semibold tabular-nums sm:order-none sm:col-start-4 sm:row-start-1"
			>
				{formatCurrency(expense.amountCents)}
			</span>
			<span className="text-muted-foreground order-3 col-span-2 flex min-w-0 items-baseline gap-x-2 text-xs sm:contents sm:text-sm">
				<span
					aria-hidden="true"
					className="pointer-events-none relative inline-flex items-center gap-1.5 tabular-nums sm:col-start-1 sm:row-start-1"
				>
					<time dateTime={expense.recordedAt}>{time}</time>
					{isFromBot && <RiTelegram2Line className="size-3.5" />}
				</span>
				<span aria-hidden="true" className="pointer-events-none sm:hidden">
					·
				</span>
				<span className="flex min-w-0 sm:col-start-3 sm:row-start-1">
					<QuickCategoryButton
						expense={expense}
						suggestions={getCategorySuggestions(expense)}
						allCategories={allCategories}
						onCategorized={onExpenseUpdated}
					/>
				</span>
			</span>
		</li>
	);
}
