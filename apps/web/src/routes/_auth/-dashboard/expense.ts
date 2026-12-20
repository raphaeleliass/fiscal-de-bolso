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

export const formatCurrency = (amountCents: number) =>
	currencyFormat.format(amountCents / 100);
export const formatTime = (isoDate: string) =>
	timeFormat.format(new Date(isoDate));

// Amount fields accept "12,50", "12.50", "1.234,56" and "1234". Anything else
// returns null rather than a guess, because a wrong amount is worse than none.
export function parseAmountToCents(rawAmount: string): number | null {
	const trimmedAmount = rawAmount.trim().replace(/^R\$\s*/u, "");
	const withoutThousands = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(trimmedAmount)
		? trimmedAmount.replaceAll(".", "")
		: trimmedAmount;
	const match = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(withoutThousands);
	if (!match) return null;
	return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export const centsToAmountInput = (amountCents: number) =>
	(amountCents / 100).toFixed(2).replace(".", ",");

/** "YYYY-MM-DD" in local time, the format of `<input type="date">`. */
export function localDayKey(date: Date) {
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${date.getFullYear()}-${month}-${day}`;
}

/** "HH:MM" in local time, the format of `<input type="time">`. */
export function localTimeKey(date: Date) {
	const hours = String(date.getHours()).padStart(2, "0");
	const minutes = String(date.getMinutes()).padStart(2, "0");
	return `${hours}:${minutes}`;
}

/** Reads the date and time inputs back as a local Date, or null if incomplete. */
export function combineDateAndTime(dayKey: string, timeKey: string) {
	const dayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
	const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeKey);
	if (!dayMatch || !timeMatch) return null;
	const [, year, month, day] = dayMatch.map(Number);
	const [, hours, minutes] = timeMatch.map(Number);
	const combined = new Date(year, month - 1, day, hours, minutes);
	return localDayKey(combined) === dayKey && localTimeKey(combined) === timeKey
		? combined
		: null;
}

export function shiftDays(date: Date, dayOffset: number) {
	const shifted = new Date(date);
	shifted.setDate(shifted.getDate() + dayOffset);
	return shifted;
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

// Keep cached changes in the same order as the API.
export function upsertExpense(expenses: Expense[], savedExpense: Expense) {
	const next = expenses.filter(({ id }) => id !== savedExpense.id);
	const savedAt = Date.parse(savedExpense.recordedAt);
	const position = next.findIndex((expense) => {
		const recordedAt = Date.parse(expense.recordedAt);
		return (
			recordedAt < savedAt ||
			(recordedAt === savedAt && expense.id < savedExpense.id)
		);
	});
	next.splice(position === -1 ? next.length : position, 0, savedExpense);
	return next;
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

// Mirrors expenseCategories in apps/server/src/modules/expenses/gemini.ts,
// the list the bot classifies into. Keep both in sync.
const botCategories = [
	"Alimentação",
	"Mercado",
	"Transporte",
	"Moradia",
	"Contas e serviços",
	"Saúde",
	"Educação",
	"Lazer",
	"Compras",
	"Assinaturas",
	"Outros",
];

/** The person's own categories, most used first, then the bot's unused ones. */
export function suggestCategories(expenses: Expense[]) {
	const usageByCategory = new Map<string, number>();
	for (const { category } of expenses) {
		if (category)
			usageByCategory.set(category, (usageByCategory.get(category) ?? 0) + 1);
	}
	const usedCategories = [...usageByCategory]
		.sort(
			([firstName, firstCount], [secondName, secondCount]) =>
				secondCount - firstCount ||
				firstName.localeCompare(secondName, "pt-BR"),
		)
		.map(([category]) => category);
	const usedComparable = new Set(usedCategories.map(comparableText));
	return [
		...usedCategories,
		...botCategories.filter(
			(category) => !usedComparable.has(comparableText(category)),
		),
	];
}

/**
 * Suggestions for one uncategorized expense: first the categories already
 * given to expenses that start with the same word ("Uber pra casa" ->
 * Transporte, from earlier "Uber" rides), then the general list.
 */
export function suggestCategoriesFor(
	expense: Expense,
	expenses: Expense[],
	generalSuggestions: string[],
) {
	const firstWord = (text: string) => comparableText(text).split(" ")[0] ?? "";
	const leadingWord = firstWord(expense.description);
	const similarUsage = new Map<string, number>();
	if (leadingWord.length >= 3)
		for (const other of expenses)
			if (other.category && firstWord(other.description) === leadingWord)
				similarUsage.set(
					other.category,
					(similarUsage.get(other.category) ?? 0) + 1,
				);
	const similarCategories = [...similarUsage]
		.sort(([, firstCount], [, secondCount]) => secondCount - firstCount)
		.map(([category]) => category);
	return [...new Set([...similarCategories, ...generalSuggestions])];
}

/** Lowercase, without accents or repeated spaces, for forgiving matches. */
export const comparableText = (text: string) =>
	text
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.replace(/\s+/g, " ")
		.trim()
		.toLocaleLowerCase("pt-BR");

// The bot saves expenses as "<bot id>:<chat id>:<message id>"; the web uses
// 32 hex characters. Until there is a source column, the id tells them apart.
export const isRecordedByBot = (expense: Expense) => expense.id.includes(":");

/**
 * Builds the ledger search once per query. Text matches ignore accents, case
 * and repeated spaces ("cafe" finds "Café"). A query that reads as an amount
 * matches amounts exactly: "12,5" or "12.50" finds R$ 12,50, and a whole
 * number like "12" finds any amount of twelve reais, not R$ 112 or R$ 120.
 */
export function createSearchMatcher(rawQuery: string) {
	const comparableQuery = comparableText(rawQuery);
	if (!comparableQuery) return () => true;
	const matchesText = (expense: Expense) =>
		[expense.description, expense.category ?? "Sem categoria"].some((value) =>
			comparableText(value).includes(comparableQuery),
		);
	const queriedAmountCents = parseAmountToCents(rawQuery);
	if (queriedAmountCents === null) return matchesText;
	// "12" or "1.234", but not "12.5": a dot only separates thousands.
	const isWholeReais = /^(R\$\s*)?(\d+|\d{1,3}(\.\d{3})+)$/u.test(
		rawQuery.trim(),
	);
	return (expense: Expense) =>
		matchesText(expense) ||
		(isWholeReais
			? Math.floor(expense.amountCents / 100) === queriedAmountCents / 100
			: expense.amountCents === queriedAmountCents);
}
