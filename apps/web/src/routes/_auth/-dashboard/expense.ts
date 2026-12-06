export interface Expense {
	id: string;
	description: string;
	category: string | null;
	amountCents: number;
	recordedAt: string;
}

export interface ExpenseDay {
	dayKey: string;
	label: string;
	totalCents: number;
	expenses: Expense[];
}

const currencyFormat = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});
const timeFormat = new Intl.DateTimeFormat("pt-BR", {
	hour: "2-digit",
	minute: "2-digit",
});
const dayFormat = new Intl.DateTimeFormat("pt-BR", {
	weekday: "short",
	day: "numeric",
	month: "short",
});
const dayWithYearFormat = new Intl.DateTimeFormat("pt-BR", {
	weekday: "short",
	day: "numeric",
	month: "short",
	year: "numeric",
});
const fullDateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
	dateStyle: "full",
	timeStyle: "short",
});
const monthNameFormat = new Intl.DateTimeFormat("pt-BR", { month: "long" });

export const formatCurrency = (amountCents: number) =>
	currencyFormat.format(amountCents / 100);
export const formatTime = (isoDate: string) =>
	timeFormat.format(new Date(isoDate));
export const formatFullDateTime = (isoDate: string) =>
	fullDateTimeFormat.format(new Date(isoDate));

// Amount fields accept "12,50", "12.50", "1.234,56" and "1234". Anything else
// is rejected rather than guessed, because a wrong amount is worse than none.
export function parseAmountToCents(rawAmount: string) {
	const trimmedAmount = rawAmount.trim().replace(/^R\$\s*/u, "");
	const withoutThousands = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(trimmedAmount)
		? trimmedAmount.replaceAll(".", "")
		: trimmedAmount;
	const match = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(withoutThousands);
	if (!match) return 0;
	return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export const centsToAmountInput = (amountCents: number) =>
	(amountCents / 100).toFixed(2).replace(".", ",");

function localDayKey(date: Date) {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

function dayLabel(date: Date, today: Date) {
	const yesterday = new Date(today);
	yesterday.setDate(today.getDate() - 1);
	if (localDayKey(date) === localDayKey(today)) return "Hoje";
	if (localDayKey(date) === localDayKey(yesterday)) return "Ontem";
	return (
		date.getFullYear() === today.getFullYear() ? dayFormat : dayWithYearFormat
	).format(date);
}

// Expects expenses newest first, as the API returns them.
export function groupExpensesByDay(
	expenses: Expense[],
	today = new Date(),
): ExpenseDay[] {
	const days: ExpenseDay[] = [];
	for (const expense of expenses) {
		const recordedAt = new Date(expense.recordedAt);
		const dayKey = localDayKey(recordedAt);
		let day = days.at(-1);
		if (day?.dayKey !== dayKey) {
			day = {
				dayKey,
				label: dayLabel(recordedAt, today),
				totalCents: 0,
				expenses: [],
			};
			days.push(day);
		}
		day.totalCents += expense.amountCents;
		day.expenses.push(expense);
	}
	return days;
}

export function summarizeMonth(expenses: Expense[], today = new Date()) {
	let totalCents = 0;
	let expenseCount = 0;
	for (const expense of expenses) {
		const recordedAt = new Date(expense.recordedAt);
		if (
			recordedAt.getFullYear() === today.getFullYear() &&
			recordedAt.getMonth() === today.getMonth()
		) {
			totalCents += expense.amountCents;
			expenseCount += 1;
		}
	}
	return { monthName: monthNameFormat.format(today), totalCents, expenseCount };
}

export function matchesSearch(expense: Expense, normalizedQuery: string) {
	if (!normalizedQuery) return true;
	return [
		expense.description,
		expense.category ?? "Sem categoria",
		formatCurrency(expense.amountCents),
		centsToAmountInput(expense.amountCents),
	].some((value) => value.toLocaleLowerCase("pt-BR").includes(normalizedQuery));
}
