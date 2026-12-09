import type { Expense } from "./expense";

/** "YYYY-MM", used in the URL (`?mes=2026-11`) and to group expenses. */
export type MonthKey = string;

/** The literal the URL uses for the uncategorized filter. Never a stored
 * category: the server saves "Sem categoria" as no category. */
export const uncategorizedLabel = "Sem categoria";

const monthYearFormat = new Intl.DateTimeFormat("pt-BR", {
	month: "long",
	year: "numeric",
});
const monthNameFormat = new Intl.DateTimeFormat("pt-BR", { month: "long" });

export function monthKeyOf(date: Date): MonthKey {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function isMonthKey(value: unknown): value is MonthKey {
	return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function firstDayOf(monthKey: MonthKey) {
	const [year, month] = monthKey.split("-").map(Number);
	return new Date(year, month - 1, 1);
}

export function shiftMonth(monthKey: MonthKey, monthOffset: number): MonthKey {
	const firstDay = firstDayOf(monthKey);
	firstDay.setMonth(firstDay.getMonth() + monthOffset);
	return monthKeyOf(firstDay);
}

const capitalize = (text: string) =>
	text.charAt(0).toLocaleUpperCase("pt-BR") + text.slice(1);

/** "Dezembro de 2026" */
export const formatMonthYear = (monthKey: MonthKey) =>
	capitalize(monthYearFormat.format(firstDayOf(monthKey)));

/** "dezembro" */
export const formatMonthName = (monthKey: MonthKey) =>
	monthNameFormat.format(firstDayOf(monthKey));

export const expenseMonthKey = (expense: Expense) =>
	monthKeyOf(new Date(expense.recordedAt));

export function expensesInMonth(expenses: Expense[], monthKey: MonthKey) {
	return expenses.filter((expense) => expenseMonthKey(expense) === monthKey);
}

/** Months that hold at least one expense, newest first. */
export function monthsWithExpenses(expenses: Expense[]): MonthKey[] {
	return [...new Set(expenses.map(expenseMonthKey))].sort().reverse();
}

export type CategoryTotal = {
	/** null for expenses without a category. */
	category: string | null;
	totalCents: number;
	expenseCount: number;
};

/** Spending per category, largest first. */
export function totalsByCategory(expenses: Expense[]): CategoryTotal[] {
	const totals = new Map<string | null, CategoryTotal>();
	for (const expense of expenses) {
		const current = totals.get(expense.category) ?? {
			category: expense.category,
			totalCents: 0,
			expenseCount: 0,
		};
		current.totalCents += expense.amountCents;
		current.expenseCount += 1;
		totals.set(expense.category, current);
	}
	return [...totals.values()].sort(
		(first, second) => second.totalCents - first.totalCents,
	);
}

export const sumCents = (expenses: Expense[]) =>
	expenses.reduce((total, expense) => total + expense.amountCents, 0);

/** Reads the `categoria` URL value: a name, "Sem categoria", or none. */
export function matchesCategoryFilter(
	expense: Expense,
	categoryFilter: string | undefined,
) {
	if (categoryFilter === undefined) return true;
	if (categoryFilter === uncategorizedLabel) return expense.category === null;
	return expense.category === categoryFilter;
}

export const countLabel = (count: number, singular: string, plural: string) =>
	`${count} ${count === 1 ? singular : plural}`;
