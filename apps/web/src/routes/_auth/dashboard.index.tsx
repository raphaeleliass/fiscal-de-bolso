import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@fiscal-de-bolso/ui/components/empty";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiAddLine, RiSearchLine } from "@remixicon/react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import { useResource } from "@/lib/api";
import { useAccount } from "./-dashboard/account-context";
import {
	type Expense,
	groupExpensesByDay,
	matchesSearch,
	suggestCategories,
} from "./-dashboard/expense";
import { ExpenseLedger } from "./-dashboard/expense-ledger";
import { ExpenseSheet } from "./-dashboard/expense-sheet";
import { MonthSummary } from "./-dashboard/month-summary";
import { TelegramStatusStrip } from "./-dashboard/telegram-status-strip";

export const Route = createFileRoute("/_auth/dashboard/")({
	component: LedgerPage,
});

const pageSize = 50;

type SheetState = {
	/** Bumped on every open so the sheet's form state starts fresh. */
	session: number;
	isOpen: boolean;
	expense?: Expense;
	returnFocusTarget?: "row" | "new-button";
};

function LedgerPage() {
	const account = useAccount();
	const expenses = useResource<Expense[]>("/api/expenses");
	const [searchText, setSearchText] = useState("");
	const [visibleCount, setVisibleCount] = useState(pageSize);
	const [sheet, setSheet] = useState<SheetState>({
		session: 0,
		isOpen: false,
	});
	const newExpenseButtonRef = useRef<HTMLButtonElement>(null);
	const searchInputRef = useRef<HTMLInputElement>(null);

	useFocusSearchShortcut(searchInputRef);

	const allExpenses = expenses.data ?? [];
	const normalizedQuery = searchText.trim().toLocaleLowerCase("pt-BR");
	const matchingExpenses = allExpenses.filter((expense) =>
		matchesSearch(expense, normalizedQuery),
	);
	const days = groupExpensesByDay(matchingExpenses);
	const hasExpenses = allExpenses.length > 0;
	const currentAccount = account.data;

	function handleOpenExpense(expense: Expense) {
		setSheet((current) => ({
			session: current.session + 1,
			isOpen: true,
			expense,
			returnFocusTarget: "row",
		}));
	}

	function handleOpenNewExpense() {
		setSheet((current) => ({
			session: current.session + 1,
			isOpen: true,
			returnFocusTarget: "new-button",
		}));
	}

	function handleSheetClose() {
		setSheet((current) => ({ ...current, isOpen: false }));
	}

	function handleExpenseSaved(savedExpense: Expense, wasNew: boolean) {
		expenses.setData((items) =>
			wasNew
				? [
						savedExpense,
						...(items ?? []).filter(({ id }) => id !== savedExpense.id),
					]
				: items?.map((item) =>
						item.id === savedExpense.id ? savedExpense : item,
					),
		);
		if (wasNew) setSearchText("");
		toast.success(wasNew ? "Despesa adicionada." : "Despesa atualizada.");
		handleSheetClose();
	}

	function handleExpenseDeleted(deletedExpense: Expense) {
		expenses.setData((items) =>
			items?.filter(({ id }) => id !== deletedExpense.id),
		);
		toast.success(`“${deletedExpense.description}” foi excluída.`);
		setSheet((current) => ({
			...current,
			isOpen: false,
			returnFocusTarget: "new-button",
		}));
	}

	function getReturnFocusTarget() {
		if (sheet.returnFocusTarget === "row" && sheet.expense) {
			const row = document.querySelector<HTMLElement>(
				`[data-expense-row="${CSS.escape(sheet.expense.id)}"]`,
			);
			if (row) return row;
		}
		return newExpenseButtonRef.current;
	}

	return (
		<>
			<header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
					Despesas
				</h1>
				{hasExpenses && <MonthSummary expenses={allExpenses} />}
			</header>

			{currentAccount && <TelegramStatusStrip account={currentAccount} />}

			<section aria-label="Lançamentos" className="flex flex-col gap-4">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					{hasExpenses && (
						<div className="relative w-full sm:max-w-sm">
							<label htmlFor="expense-search" className="sr-only">
								Buscar despesas
							</label>
							<RiSearchLine
								aria-hidden="true"
								className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
							/>
							<Input
								ref={searchInputRef}
								id="expense-search"
								type="search"
								variant="comfortable"
								placeholder="Descrição, categoria ou valor"
								aria-keyshortcuts="/"
								className="pl-9"
								value={searchText}
								onChange={(event) => {
									setSearchText(event.target.value);
									setVisibleCount(pageSize);
								}}
							/>
						</div>
					)}
					<Button
						ref={newExpenseButtonRef}
						size="lg"
						variant={hasExpenses ? "outline" : "default"}
						disabled={expenses.loading && !hasExpenses}
						onClick={handleOpenNewExpense}
					>
						<RiAddLine aria-hidden="true" />
						Nova despesa
					</Button>
				</div>

				<LoadState resource={expenses} skeletonRows={4} />

				{expenses.data && !hasExpenses && (
					<Empty className="border-border border">
						<EmptyHeader>
							<EmptyTitle>Nenhuma despesa ainda</EmptyTitle>
							<EmptyDescription>
								{currentAccount?.telegram?.status === "approved"
									? "Mande uma mensagem como 12,50 Café ao bot e ela aparece aqui."
									: "Adicione a primeira em Nova despesa, ou conecte o Telegram acima para registrar pelo bot."}
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}

				{normalizedQuery && hasExpenses && matchingExpenses.length === 0 && (
					<p role="status" className="text-muted-foreground text-sm">
						Nenhuma despesa corresponde a “{searchText.trim()}”.
					</p>
				)}

				{matchingExpenses.length > 0 && (
					<ExpenseLedger
						days={days}
						visibleCount={visibleCount}
						onOpenExpense={handleOpenExpense}
					/>
				)}

				{matchingExpenses.length > visibleCount && (
					<Button
						size="lg"
						variant="outline"
						className="self-start"
						onClick={() => setVisibleCount(visibleCount + pageSize)}
					>
						Carregar mais
					</Button>
				)}
			</section>

			<ExpenseSheet
				key={sheet.session}
				isOpen={sheet.isOpen}
				expense={sheet.expense}
				categorySuggestions={suggestCategories(allExpenses)}
				onClose={handleSheetClose}
				onSaved={handleExpenseSaved}
				onDeleted={handleExpenseDeleted}
				getReturnFocusTarget={getReturnFocusTarget}
			/>
		</>
	);
}

// "/" jumps to search, unless the person is already typing somewhere.
function useFocusSearchShortcut(
	searchInputRef: React.RefObject<HTMLInputElement | null>,
) {
	useEffect(() => {
		function handleKeyDown(event: KeyboardEvent) {
			if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey)
				return;
			const target = event.target as HTMLElement | null;
			if (target?.closest("input, textarea, select, [contenteditable='true']"))
				return;
			if (!searchInputRef.current) return;
			event.preventDefault();
			searchInputRef.current.focus();
		}
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [searchInputRef]);
}
