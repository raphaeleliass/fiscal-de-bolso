import { useCallback, useEffect, useRef } from "react";
import { ENV } from "@/env.public";
import { api } from "@/lib/api";
import type { Expense } from "./expense";

/** How long "Desfazer" stays possible before the deletion reaches the server. */
export const undoWindowMs = 8000;

type DeferredDeleteHandlers = {
	/** The server refused the deletion; the expense should come back. */
	onDeleteFailed: (expense: Expense, errorMessage: string) => void;
};

const deletePath = (expenseId: string) =>
	`/api/expenses/${encodeURIComponent(expenseId)}`;

/**
 * Deleting hides the expense at once but sends the request only after the
 * undo window, so undoing never has to recreate anything (bot entries can't
 * be recreated through the API). Leaving the page sends what is pending.
 */
export function useDeferredDelete({ onDeleteFailed }: DeferredDeleteHandlers) {
	const pendingDeletions = useRef(
		new Map<string, { expense: Expense; timer: number }>(),
	);
	const onDeleteFailedRef = useRef(onDeleteFailed);
	onDeleteFailedRef.current = onDeleteFailed;

	// Reads only refs, so it stays the same function across renders.
	const commit = useCallback(async (expenseId: string) => {
		const pending = pendingDeletions.current.get(expenseId);
		if (!pending) return;
		window.clearTimeout(pending.timer);
		pendingDeletions.current.delete(expenseId);
		try {
			await api(deletePath(expenseId), { method: "DELETE" });
		} catch (error) {
			onDeleteFailedRef.current(pending.expense, (error as Error).message);
		}
	}, []);

	function scheduleDelete(expense: Expense) {
		const timer = window.setTimeout(
			() => void commit(expense.id),
			undoWindowMs,
		);
		pendingDeletions.current.set(expense.id, { expense, timer });
	}

	/** Returns false when the deletion was already sent and can't be undone. */
	function cancelDelete(expenseId: string) {
		const pending = pendingDeletions.current.get(expenseId);
		if (!pending) return false;
		window.clearTimeout(pending.timer);
		pendingDeletions.current.delete(expenseId);
		return true;
	}

	useEffect(() => {
		const pending = pendingDeletions.current;
		// keepalive lets the request finish after the tab closes or reloads.
		function flushOnPageHide() {
			for (const expenseId of pending.keys()) {
				window.clearTimeout(pending.get(expenseId)?.timer);
				void fetch(`${ENV.VITE_SERVER_URL}${deletePath(expenseId)}`, {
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
			// Moving to another area of the app: send now instead of dropping it.
			for (const expenseId of [...pending.keys()]) void commit(expenseId);
		};
	}, [commit]);

	return { scheduleDelete, cancelDelete };
}
