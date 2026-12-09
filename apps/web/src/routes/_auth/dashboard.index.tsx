import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@fiscal-de-bolso/ui/components/empty";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import { useResource } from "@/lib/api";
import { useAccount } from "./-dashboard/account-context";
import { CategoryBreakdown } from "./-dashboard/category-breakdown";
import {
	type Expense,
	groupExpensesByDay,
	matchesSearch,
	suggestCategories,
} from "./-dashboard/expense";
import { ExpenseLedger } from "./-dashboard/expense-ledger";
import { ExpenseSheet } from "./-dashboard/expense-sheet";
import { LedgerSkeleton } from "./-dashboard/ledger-skeleton";
import { LedgerToolbar } from "./-dashboard/ledger-toolbar";
import {
	filteredLabel,
	ListSummary,
	resultsLabel,
} from "./-dashboard/list-summary";
import {
	expensesInMonth,
	formatMonthName,
	formatMonthYear,
	isMonthKey,
	type MonthKey,
	matchesCategoryFilter,
	monthKeyOf,
	monthsWithExpenses,
	shiftMonth,
	sumCents,
	totalsByCategory,
	uncategorizedLabel,
} from "./-dashboard/month";
import { MonthHeader } from "./-dashboard/month-header";
import { TelegramStatusStrip } from "./-dashboard/telegram-status-strip";
import {
	undoWindowMs,
	useDeferredDelete,
} from "./-dashboard/use-deferred-delete";
import { useLedgerShortcuts } from "./-dashboard/use-ledger-shortcuts";

type LedgerSearch = {
	/** "YYYY-MM"; absent means the current month. */
	mes?: MonthKey;
	/** A category name, or "Sem categoria" for uncategorized expenses. */
	categoria?: string;
};

export const Route = createFileRoute("/_auth/dashboard/")({
	component: LedgerPage,
	validateSearch: (search: Record<string, unknown>): LedgerSearch => ({
		mes: isMonthKey(search.mes) ? search.mes : undefined,
		categoria:
			typeof search.categoria === "string" && search.categoria.trim()
				? search.categoria
				: undefined,
	}),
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
	const search = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	const [searchText, setSearchText] = useState("");
	const [visibleCount, setVisibleCount] = useState(pageSize);
	const [sheet, setSheet] = useState<SheetState>({
		session: 0,
		isOpen: false,
	});
	const newExpenseButtonRef = useRef<HTMLButtonElement>(null);
	const searchInputRef = useRef<HTMLInputElement>(null);

	const allExpenses = expenses.data ?? [];
	const currentMonthKey = monthKeyOf(new Date());
	const monthKey =
		search.mes && search.mes < currentMonthKey ? search.mes : currentMonthKey;
	const isCurrentMonth = monthKey === currentMonthKey;
	const knownMonths = monthsWithExpenses(allExpenses);
	const earliestMonthKey = knownMonths.at(-1);
	const canGoBack =
		earliestMonthKey !== undefined && monthKey > earliestMonthKey;

	const monthExpenses = expensesInMonth(allExpenses, monthKey);
	const monthTotalCents = sumCents(monthExpenses);
	const categoryTotals = totalsByCategory(monthExpenses);
	const uncategorizedCount =
		categoryTotals.find(({ category }) => category === null)?.expenseCount ?? 0;

	const normalizedQuery = searchText.trim().toLocaleLowerCase("pt-BR");
	const isSearching = normalizedQuery !== "";
	const listedExpenses = isSearching
		? allExpenses.filter((expense) => matchesSearch(expense, normalizedQuery))
		: monthExpenses.filter((expense) =>
				matchesCategoryFilter(expense, search.categoria),
			);
	const days = groupExpensesByDay(listedExpenses);
	const categorySuggestions = suggestCategories(allExpenses);
	const hasExpenses = allExpenses.length > 0;
	const currentAccount = account.data;

	function handleMonthChange(monthOffset: number) {
		setVisibleCount(pageSize);
		void navigate({
			// Read the month from the URL being updated, not from this render,
			// so quick repeated key presses each move one month.
			search: (current) => {
				const fromMonthKey =
					current.mes && current.mes < currentMonthKey
						? current.mes
						: currentMonthKey;
				const nextMonthKey = shiftMonth(fromMonthKey, monthOffset);
				const isOutOfRange =
					nextMonthKey > currentMonthKey ||
					earliestMonthKey === undefined ||
					nextMonthKey < earliestMonthKey;
				if (isOutOfRange) return current;
				return {
					...current,
					mes: nextMonthKey === currentMonthKey ? undefined : nextMonthKey,
				};
			},
		});
	}

	function handleSelectCategory(category: string | undefined) {
		setVisibleCount(pageSize);
		void navigate({
			search: (current) => ({ ...current, categoria: category }),
			replace: true,
		});
	}

	useLedgerShortcuts({ searchInputRef, onMonthChange: handleMonthChange });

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

	function replaceExpense(updatedExpense: Expense) {
		expenses.setData((items) =>
			items?.map((item) =>
				item.id === updatedExpense.id ? updatedExpense : item,
			),
		);
	}

	function handleExpenseSaved(savedExpense: Expense, wasNew: boolean) {
		if (wasNew)
			expenses.setData((items) => [
				savedExpense,
				...(items ?? []).filter(({ id }) => id !== savedExpense.id),
			]);
		else replaceExpense(savedExpense);
		if (wasNew) setSearchText("");
		toast.success(wasNew ? "Despesa adicionada." : "Despesa atualizada.");
		handleSheetClose();
	}

	function handleQuickCategorized(updatedExpense: Expense) {
		replaceExpense(updatedExpense);
		toast.success(
			`“${updatedExpense.description}” agora está em ${updatedExpense.category}.`,
		);
	}

	function restoreExpense(expense: Expense) {
		expenses.setData((items) =>
			[...(items ?? []).filter(({ id }) => id !== expense.id), expense].sort(
				(first, second) =>
					second.recordedAt.localeCompare(first.recordedAt) ||
					second.id.localeCompare(first.id),
			),
		);
	}

	const { scheduleDelete, cancelDelete } = useDeferredDelete({
		onDeleteFailed: (expense, errorMessage) => {
			restoreExpense(expense);
			toast.error(`Não foi possível excluir “${expense.description}”.`, {
				description: errorMessage,
			});
		},
	});

	function handleExpenseDeleted(deletedExpense: Expense) {
		expenses.setData((items) =>
			items?.filter(({ id }) => id !== deletedExpense.id),
		);
		scheduleDelete(deletedExpense);
		toast(`Despesa “${deletedExpense.description}” excluída.`, {
			duration: undoWindowMs,
			action: {
				label: "Desfazer",
				onClick: () => {
					if (!cancelDelete(deletedExpense.id)) return;
					restoreExpense(deletedExpense);
					toast.success(`“${deletedExpense.description}” está de volta.`);
				},
			},
		});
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

	const toolbar = (
		<LedgerToolbar
			searchText={searchText}
			onSearchTextChange={(nextSearchText) => {
				setSearchText(nextSearchText);
				setVisibleCount(pageSize);
			}}
			searchInputRef={searchInputRef}
			newExpenseButtonRef={newExpenseButtonRef}
			isNewExpenseDisabled={expenses.data === undefined}
			onNewExpense={handleOpenNewExpense}
		/>
	);

	return (
		<>
			{expenses.data === undefined ? (
				expenses.error ? (
					<section className="flex flex-col gap-4">
						<h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
							Despesas
						</h1>
						<LoadState
							resource={expenses}
							errorTitle="Não foi possível carregar suas despesas."
						/>
					</section>
				) : (
					<LedgerSkeleton />
				)
			) : !hasExpenses ? (
				<section className="flex flex-col gap-6">
					<h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
						Despesas
					</h1>
					{currentAccount && <TelegramStatusStrip account={currentAccount} />}
					<Empty className="border-border border">
						<EmptyHeader>
							<EmptyTitle>Nenhuma despesa ainda</EmptyTitle>
							<EmptyDescription>
								{currentAccount?.telegram?.status === "approved" ? (
									<>
										Mande ao bot uma mensagem como{" "}
										<code className="bg-muted text-foreground px-1.5 py-0.5 whitespace-nowrap">
											12,50 Café
										</code>{" "}
										e ela aparece aqui.
									</>
								) : (
									"Adicione a primeira em Nova despesa, ou conecte o Telegram acima para registrar pelo bot."
								)}
							</EmptyDescription>
						</EmptyHeader>
						<Button
							ref={newExpenseButtonRef}
							size="lg"
							onClick={handleOpenNewExpense}
						>
							Nova despesa
						</Button>
					</Empty>
				</section>
			) : (
				<>
					<MonthHeader
						monthKey={monthKey}
						isCurrentMonth={isCurrentMonth}
						canGoBack={canGoBack}
						totalCents={monthTotalCents}
						expenseCount={monthExpenses.length}
						uncategorizedCount={uncategorizedCount}
						isUncategorizedFiltered={search.categoria === uncategorizedLabel}
						onMonthChange={handleMonthChange}
						onShowUncategorized={() =>
							handleSelectCategory(
								search.categoria === uncategorizedLabel
									? undefined
									: uncategorizedLabel,
							)
						}
					/>

					{currentAccount && <TelegramStatusStrip account={currentAccount} />}

					{!isSearching && (
						<CategoryBreakdown
							totals={categoryTotals}
							monthTotalCents={monthTotalCents}
							selectedCategory={search.categoria}
							onSelectCategory={handleSelectCategory}
						/>
					)}

					<section aria-label="Lançamentos" className="flex flex-col gap-4">
						{toolbar}

						{isSearching ? (
							<ListSummary
								label={resultsLabel(listedExpenses.length)}
								totalCents={sumCents(listedExpenses)}
								clearLabel="Limpar busca"
								onClear={() => {
									setSearchText("");
									searchInputRef.current?.focus();
								}}
							/>
						) : (
							search.categoria && (
								<ListSummary
									label={filteredLabel(search.categoria, listedExpenses.length)}
									totalCents={sumCents(listedExpenses)}
									clearLabel="Ver todas"
									onClear={() => handleSelectCategory(undefined)}
								/>
							)
						)}

						{!isSearching && monthExpenses.length === 0 && (
							<EmptyMonth monthKey={monthKey} latestMonthKey={knownMonths[0]} />
						)}

						{listedExpenses.length > 0 && (
							<ExpenseLedger
								days={days}
								visibleCount={visibleCount}
								showMonthHeadings={isSearching}
								categorySuggestions={categorySuggestions}
								onOpenExpense={handleOpenExpense}
								onExpenseUpdated={handleQuickCategorized}
							/>
						)}

						{listedExpenses.length > visibleCount && (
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
					{/* Keeps the last rows clear of the docked phone button. */}
					<div aria-hidden="true" className="h-16 sm:hidden" />
				</>
			)}

			<ExpenseSheet
				key={sheet.session}
				isOpen={sheet.isOpen}
				expense={sheet.expense}
				categorySuggestions={categorySuggestions}
				onClose={handleSheetClose}
				onSaved={handleExpenseSaved}
				onDeleted={handleExpenseDeleted}
				getReturnFocusTarget={getReturnFocusTarget}
			/>
		</>
	);
}

type EmptyMonthProps = { monthKey: MonthKey; latestMonthKey?: MonthKey };

function EmptyMonth({ monthKey, latestMonthKey }: EmptyMonthProps) {
	return (
		<p className="text-muted-foreground border-border border px-4 py-6 text-sm">
			Nenhuma despesa em {formatMonthName(monthKey)}.
			{latestMonthKey && latestMonthKey !== monthKey && (
				<>
					{" "}
					<Link
						to="/dashboard"
						search={(current) => ({ ...current, mes: latestMonthKey })}
						className="text-foreground underline underline-offset-4"
					>
						Ir para {formatMonthYear(latestMonthKey).toLowerCase()}
					</Link>
				</>
			)}
		</p>
	);
}
