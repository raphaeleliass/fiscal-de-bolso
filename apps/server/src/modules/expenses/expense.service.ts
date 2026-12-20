import { expense } from "@fiscal-de-bolso/db/schema/expense";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "../../services";
import { matchKnownCategory } from "./expense-category";
import { expenseCategories } from "./gemini";

export async function resolveCategoryForUser(
	userId: string,
	rawCategory: string,
) {
	const known = matchKnownCategory(rawCategory, expenseCategories);
	if (
		known === null ||
		expenseCategories.some((category) => category === known)
	)
		return known;
	const usedCategories = await db
		.selectDistinct({ category: expense.category })
		.from(expense)
		.where(and(eq(expense.userId, userId), isNotNull(expense.category)));
	return matchKnownCategory(rawCategory, [
		...expenseCategories,
		...usedCategories.flatMap(({ category }) => (category ? [category] : [])),
	]);
}
