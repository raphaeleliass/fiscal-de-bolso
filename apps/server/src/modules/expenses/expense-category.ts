const uncategorized = "Sem categoria";

// "alimentacao", "ALIMENTAÇÃO " and "Alimentação" are the same category to a
// person, so they are compared without case, accents or repeated spaces.
const comparableCategory = (category: string) =>
	category
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.replace(/\s+/g, " ")
		.trim()
		.toLocaleLowerCase("pt-BR");

/**
 * Returns the spelling already in use for a category, so typing variations
 * don't split one category into several. Known categories listed first win.
 * An empty value or "Sem categoria" means no category.
 */
export function matchKnownCategory(
	rawCategory: string,
	knownCategories: readonly string[],
): string | null {
	const category = rawCategory.replace(/\s+/g, " ").trim();
	if (!category) return null;
	const comparable = comparableCategory(category);
	if (comparable === comparableCategory(uncategorized)) return null;
	return (
		knownCategories.find((known) => comparableCategory(known) === comparable) ??
		category
	);
}
