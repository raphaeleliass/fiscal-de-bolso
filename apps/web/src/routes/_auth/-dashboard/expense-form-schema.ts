import { z } from "zod";
import {
	centsToAmountInput,
	combineDateAndTime,
	type Expense,
	localDayKey,
	localTimeKey,
	parseAmountToCents,
} from "./expense";
import type { RecordedAtValue } from "./recorded-at-field";

// The browser and server clocks can differ by a little; the server allows
// the same few minutes before calling a date "in the future".
const futureToleranceMs = 5 * 60 * 1000;

export type ExpenseFormValues = {
	amount: string;
	description: string;
	/** "" for "Sem categoria". */
	category: string;
	recordedAt: RecordedAtValue;
};

export function initialExpenseFormValues(expense?: Expense): ExpenseFormValues {
	const recordedAt = expense ? new Date(expense.recordedAt) : new Date();
	return {
		amount: expense ? centsToAmountInput(expense.amountCents) : "",
		description: expense?.description ?? "",
		category: expense?.category ?? "",
		recordedAt: {
			dayKey: localDayKey(recordedAt),
			timeKey: localTimeKey(recordedAt),
		},
	};
}

/**
 * Validates the form and turns it into what the server takes. The date is
 * checked against the future only when it was edited, so an entry whose
 * phone clock ran ahead can still be fixed, and an untouched date comes out
 * as undefined: the server then keeps it (or uses "now" for a new expense).
 */
export function createExpenseFormSchema(startingRecordedAt: RecordedAtValue) {
	return z.object({
		amount: z.string().transform((rawAmount, context) => {
			const amountCents = parseAmountToCents(rawAmount);
			if (amountCents === null || amountCents === 0) {
				context.addIssue({
					code: "custom",
					message:
						amountCents === 0
							? "Informe um valor maior que zero."
							: rawAmount.trim()
								? "Não entendi esse valor. Use o formato 12,50 ou 1.234,56."
								: "Informe o valor, como 12,50.",
				});
				return z.NEVER;
			}
			return amountCents;
		}),
		description: z
			.string()
			.trim()
			.min(1, "Informe uma descrição, como Café ou Mercado.")
			.max(200, "Use até 200 caracteres."),
		category: z.string().trim().max(60, "Use até 60 caracteres."),
		recordedAt: z
			.object({ dayKey: z.string(), timeKey: z.string() })
			.transform((recordedAt, context) => {
				const hasChanged =
					recordedAt.dayKey !== startingRecordedAt.dayKey ||
					recordedAt.timeKey !== startingRecordedAt.timeKey;
				const date = combineDateAndTime(recordedAt.dayKey, recordedAt.timeKey);
				if (!date) {
					context.addIssue({
						code: "custom",
						message: "Informe a data e o horário do gasto.",
					});
					return z.NEVER;
				}
				if (hasChanged && date.getTime() > Date.now() + futureToleranceMs) {
					context.addIssue({
						code: "custom",
						message: "A data não pode estar no futuro.",
					});
					return z.NEVER;
				}
				return hasChanged ? date.toISOString() : undefined;
			}),
	});
}

export type ExpenseFormOutput = z.output<
	ReturnType<typeof createExpenseFormSchema>
>;
