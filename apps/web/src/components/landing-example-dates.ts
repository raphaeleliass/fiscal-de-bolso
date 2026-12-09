// The landing's example dates follow the visitor's calendar, so the demo never
// shows a stale month. Amounts stay fixed and labelled as fictitious.

const monthAbbreviations = [
	"jan",
	"fev",
	"mar",
	"abr",
	"mai",
	"jun",
	"jul",
	"ago",
	"set",
	"out",
	"nov",
	"dez",
];

const monthYearFormat = new Intl.DateTimeFormat("pt-BR", {
	month: "long",
	year: "numeric",
});

/**
 * "9 dez" for today minus `daysAgo`, clamped to the 1st so every example
 * stays inside the current month (the preview shows one month).
 */
export function formatExampleDay(daysAgo: number, today = new Date()) {
	const exampleDay = Math.max(1, today.getDate() - daysAgo);
	return `${exampleDay} ${monthAbbreviations[today.getMonth()]}`;
}

/** "Dezembro de 2026" for the current month. */
export function formatExampleMonth(today = new Date()) {
	const monthYear = monthYearFormat.format(today);
	return monthYear.charAt(0).toUpperCase() + monthYear.slice(1);
}
