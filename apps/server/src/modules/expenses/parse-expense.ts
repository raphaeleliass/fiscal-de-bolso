import { tidyExpenseTitle } from "./expense-title";

export function parseExpense(message: string) {
	const match = /^(\d{1,7})(?:[,.](\d{1,2}))?\s+(.+)$/u.exec(message.trim());
	if (!match) return null;
	const [, reais, cents, description] = match;
	const amountCents =
		Number(reais) * 100 + Number((cents ?? "").padEnd(2, "0"));
	if (!amountCents || !description?.trim() || description.trim().length > 200)
		return null;
	return { amountCents, description: tidyExpenseTitle(description) };
}
