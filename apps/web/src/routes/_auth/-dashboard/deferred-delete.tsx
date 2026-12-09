import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { ENV } from "@/env.public";
import type { Expense } from "./expense";
import { expensePath, useDeleteExpense } from "./expense-queries";

/** How long "Desfazer" stays possible before the deletion reaches the server. */
export const undoWindowMs = 8000;

type PendingDeletion = {
	expense: Expense;
	timer: number;
	toastId: string | number;
};

type DeferredDelete = {
	/** Pending and already deleted expenses; lists leave these out. */
	hiddenExpenseIds: ReadonlySet<string>;
	deleteWithUndo: (expense: Expense) => void;
};

const DeferredDeleteContext = createContext<DeferredDelete | null>(null);

/**
 * Deleting hides the expense at once but sends the request only after the
 * undo window, so undoing never has to recreate anything (bot entries can't
 * be recreated through the API).
 *
 * This lives in the dashboard layout, not in the ledger, so "Desfazer" keeps
 * working while the person moves between the ledger and the Telegram tab.
 * Leaving the dashboard, or the page, sends whatever is still pending.
 */
export function DeferredDeleteProvider({ children }: { children: ReactNode }) {
	const pendingDeletions = useRef(new Map<string, PendingDeletion>());
	// mutateAsync keeps its identity across renders, so commit stays stable.
	const { mutateAsync: deleteExpense } = useDeleteExpense();
	const [hiddenExpenseIds, setHiddenExpenseIds] = useState<ReadonlySet<string>>(
		() => new Set(),
	);

	const showExpense = useCallback((expenseId: string) => {
		setHiddenExpenseIds((current) => {
			const next = new Set(current);
			next.delete(expenseId);
			return next;
		});
	}, []);

	// Reads only refs and stable setters, so it is the same function every render.
	const commit = useCallback(
		async (expenseId: string) => {
			const pending = pendingDeletions.current.get(expenseId);
			if (!pending) return;
			window.clearTimeout(pending.timer);
			pendingDeletions.current.delete(expenseId);
			toast.dismiss(pending.toastId);
			try {
				await deleteExpense(expenseId);
			} catch (error) {
				showExpense(expenseId);
				toast.error(
					`Não foi possível excluir “${pending.expense.description}”.`,
					{ description: (error as Error).message },
				);
			}
		},
		[showExpense, deleteExpense],
	);

	const undo = useCallback(
		(expense: Expense) => {
			const pending = pendingDeletions.current.get(expense.id);
			if (!pending) {
				toast.error(`“${expense.description}” já tinha sido excluída.`);
				return;
			}
			window.clearTimeout(pending.timer);
			pendingDeletions.current.delete(expense.id);
			showExpense(expense.id);
			toast.success(`“${expense.description}” está de volta.`);
		},
		[showExpense],
	);

	const deleteWithUndo = useCallback(
		(expense: Expense) => {
			setHiddenExpenseIds((current) => new Set(current).add(expense.id));
			const toastId = toast(`Despesa “${expense.description}” excluída.`, {
				duration: undoWindowMs,
				action: { label: "Desfazer", onClick: () => undo(expense) },
			});
			const timer = window.setTimeout(
				() => void commit(expense.id),
				undoWindowMs,
			);
			pendingDeletions.current.set(expense.id, { expense, timer, toastId });
		},
		[commit, undo],
	);

	useEffect(() => {
		const pending = pendingDeletions.current;
		// keepalive lets the request finish after the tab closes or reloads.
		function flushOnPageHide() {
			for (const [expenseId, deletion] of pending) {
				window.clearTimeout(deletion.timer);
				// The page may come back from the back-forward cache: no stale undo.
				toast.dismiss(deletion.toastId);
				void fetch(`${ENV.VITE_SERVER_URL}${expensePath(expenseId)}`, {
					method: "DELETE",
					credentials: "include",
					keepalive: true,
				});
			}
			pending.clear();
		}
		window.addEventListener("pagehide", flushOnPageHide);
		return () => {
			window.removeEventListener("pagehide", flushOnPageHide);
			// Leaving the dashboard: send now (closing each toast) instead of dropping it.
			for (const expenseId of [...pending.keys()]) void commit(expenseId);
		};
	}, [commit]);

	return (
		<DeferredDeleteContext.Provider
			value={{ hiddenExpenseIds, deleteWithUndo }}
		>
			{children}
		</DeferredDeleteContext.Provider>
	);
}

export function useDeferredDelete() {
	const deferredDelete = useContext(DeferredDeleteContext);
	if (!deferredDelete)
		throw new Error("useDeferredDelete must be used inside the dashboard");
	return deferredDelete;
}
