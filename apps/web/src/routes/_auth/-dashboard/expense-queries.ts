import {
	type QueryClient,
	queryOptions,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Expense } from "./expense";

export const expensesQueryKey = ["expenses"] as const;

export const expensesQueryOptions = queryOptions({
	queryKey: expensesQueryKey,
	queryFn: ({ signal }) => api<Expense[]>("/api/expenses", { signal }),
});

const expensePath = (expenseId: string) =>
	`/api/expenses/${encodeURIComponent(expenseId)}`;

/** What the server accepts when creating or editing an expense. */
export type ExpenseInput = {
	description: string;
	/** "" saves "Sem categoria". */
	category: string;
	amountCents?: number;
	/** ISO date; left out, the server keeps the current one (or uses now). */
	recordedAt?: string;
};

// The server answers with the saved expense, so the cache takes it as is
// instead of refetching the whole list.
function putInCache(queryClient: QueryClient, savedExpense: Expense) {
	queryClient.setQueryData<Expense[]>(expensesQueryKey, (expenses = []) =>
		expenses.some(({ id }) => id === savedExpense.id)
			? expenses.map((expense) =>
					expense.id === savedExpense.id ? savedExpense : expense,
				)
			: [savedExpense, ...expenses],
	);
}

export function useCreateExpense() {
	const queryClient = useQueryClient();
	return useMutation({
		// The id comes from the browser so a retried request can't add twice.
		mutationFn: (input: ExpenseInput & { id: string; amountCents: number }) =>
			api<Expense>("/api/expenses", {
				method: "POST",
				body: JSON.stringify(input),
			}),
		onSuccess: (savedExpense) => putInCache(queryClient, savedExpense),
	});
}

export function useUpdateExpense() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, ...input }: ExpenseInput & { id: string }) =>
			api<Expense>(expensePath(id), {
				method: "PATCH",
				body: JSON.stringify(input),
			}),
		onSuccess: (savedExpense) => putInCache(queryClient, savedExpense),
	});
}

export function useDeleteExpense() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (expenseId: string) =>
			api<{ ok: true }>(expensePath(expenseId), { method: "DELETE" }),
		onSuccess: (_, expenseId) =>
			queryClient.setQueryData<Expense[]>(expensesQueryKey, (expenses) =>
				expenses?.filter(({ id }) => id !== expenseId),
			),
	});
}

export { expensePath };
