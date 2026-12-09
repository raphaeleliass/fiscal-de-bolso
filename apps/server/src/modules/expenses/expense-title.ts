// What people say or dictate ("25 reais de um maço de cigarro que comprei")
// is not what a statement should show ("Maço de cigarro"). These rules undo
// the spoken parts that carry no meaning once the amount is stored apart.

// The amount's unit, left behind once the number is parsed out.
const leadingCurrency = /^(?:r\$|reais|real|contos?|pilas?)(?=\s|$)\s*/iu;
// Narration before the thing bought: "gastei", "paguei", "gastos com"...
const leadingNarration =
	/^(?:gastei|paguei|comprei|gastos?|despesas?)(?:\s+(?:com|no|na|nos|nas|em|de|do|da|pra|para|pro))?(?=\s|$)\s*/iu;
// Connectors and articles that only made sense after the amount.
const leadingFiller =
	/^(?:de|do|da|dos|das|em|no|na|nos|nas|com|pra|para|pro|um|uma|uns|umas|o|a|os|as)(?=\s)\s*/iu;
// "...que comprei", "...que eu paguei hoje".
const trailingNarration =
	/\s+que\s+(?:eu\s+)?(?:comprei|paguei|gastei|peguei|tomei|comi)(?:\s.*)?$/iu;

function capitalizeFirstWord(title: string) {
	// Mixed-case words ("iFood") are spelled that way on purpose.
	return /^\p{Ll}+(?:\s|$)/u.test(title)
		? title.charAt(0).toLocaleUpperCase("pt-BR") + title.slice(1)
		: title;
}

export function tidyExpenseTitle(rawTitle: string) {
	const collapsed = rawTitle
		.replace(/\s+/g, " ")
		.trim()
		.replace(/[.!;,]+$/u, "");
	let title = collapsed.replace(leadingCurrency, "");
	let previousTitle: string;
	do {
		previousTitle = title;
		title = title.replace(leadingNarration, "").replace(leadingFiller, "");
	} while (title !== previousTitle);
	title = title.replace(trailingNarration, "").trim();
	// Never trade a description for nothing: keep what was said if the rules
	// would strip it all ("reais").
	return capitalizeFirstWord(title || collapsed);
}
