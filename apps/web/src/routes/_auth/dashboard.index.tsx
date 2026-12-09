import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@fiscal-de-bolso/ui/components/empty";
import { RiTelegram2Line } from "@remixicon/react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { LoadState } from "@/components/load-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { api, useResource } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAccount } from "./-dashboard/account-context";
import { CategoryBreakdown } from "./-dashboard/category-breakdown";
import { useDeferredDelete } from "./-dashboard/deferred-delete";
import {
	createSearchMatcher,
	type Expense,
	groupExpensesByDay,
	suggestCategories,
	suggestCategoriesFor,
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
import { SearchHeader } from "./-dashboard/search-header";
import { TelegramStatusStrip } from "./-dashboard/telegram-status-strip";
import { useLedgerShortcuts } from "./-dashboard/use-ledger-shortcuts";

type LedgerSearch = {
	/** "YYYY-MM"; absent means the current month. */
	mes?: MonthKey;
	/** A category name, or "Sem categoria" for uncategorized expenses. */
	categoria?: string;
	/** The search text, so a reload or a shared link keeps the results. */
	busca?: string;
};

export const Route = createFileRoute("/_auth/dashboard/")({
	component: LedgerPage,
	validateSearch: (search: Record<string, unknown>): LedgerSearch => ({
		mes: isMonthKey(search.mes) ? search.mes : undefined,
		categoria:
			typeof search.categoria === "string" && search.categoria.trim()
				? search.categoria
				: undefined,
		busca:
			typeof search.busca === "string" && search.busca.trim()
				? search.busca
				: undefined,
	}),
});

const pageSize = 50;

type SheetState = {
	/** Bumped on every open so the sheet's form state starts fresh. */
	session: number;
	isOpen: boolean;
	expense?: Expense;
	/** The row focus returns to on close; without one, Nova despesa. */
	returnFocusRowId?: string;
};

function LedgerPage() {
	const account = useAccount();
	const expenses = useResource<Expense[]>("/api/expenses");
	const search = Route.useSearch();
	const navigate = useNavigate({ from: Route.fullPath });
	// The field keeps its own state while typing; the URL mirrors it.
	const [searchText, setSearchTextState] = useState(search.busca ?? "");
	const [visibleCount, setVisibleCount] = useState(pageSize);
	const [sheet, setSheet] = useState<SheetState>({
		session: 0,
		isOpen: false,
	});
	const newExpenseButtonRef = useRef<HTMLButtonElement>(null);

	function setSearchText(nextSearchText: string) {
		setSearchTextState(nextSearchText);
		void navigate({
			search: (current) => ({
				...current,
				busca: nextSearchText.trim() ? nextSearchText : undefined,
			}),
			// One history entry per search, not one per keystroke, and the page
			// stays where the person is typing.
			replace: true,
			resetScroll: false,
		});
	}
	const searchInputRef = useRef<HTMLInputElement>(null);

	const { hiddenExpenseIds, deleteWithUndo } = useDeferredDelete();
	// A refetch can still return expenses whose deletion is pending or just sent.
	const allExpenses = (expenses.data ?? []).filter(
		({ id }) => !hiddenExpenseIds.has(id),
	);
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

	const isSearching = searchText.trim() !== "";
	const listedExpenses = isSearching
		? allExpenses.filter(createSearchMatcher(searchText))
		: monthExpenses.filter((expense) =>
				matchesCategoryFilter(expense, search.categoria),
			);
	const days = groupExpensesByDay(listedExpenses);
	const categorySuggestions = suggestCategories(allExpenses);
	const hasExpenses = allExpenses.length > 0;
	const currentAccount = account.data;
	const isTelegramConnected = currentAccount?.telegram?.status === "approved";

	function handleMonthChange(monthOffset: number) {
		// Search results span every month; the arrows would change nothing visible.
		if (isSearching) return;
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
				// The category filter stays, so one category can be compared across
				// months; a month without it says so instead of showing nothing.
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
			returnFocusRowId: expense.id,
		}));
	}

	function handleOpenNewExpense() {
		setSheet((current) => ({
			session: current.session + 1,
			isOpen: true,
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
		const expenseBeforeEdit = sheet.expense;
		if (wasNew || !expenseBeforeEdit) toast.success("Despesa adicionada.");
		else
			toast.success("Despesa atualizada.", {
				// A change made by mistake in the editor is as easy to take back
				// as one made in the quick picker.
				action: {
					label: "Desfazer",
					onClick: () => void handleUndoEdit(expenseBeforeEdit, savedExpense),
				},
			});
		handleSheetClose();
	}

	async function handleUndoEdit(
		expenseBeforeEdit: Expense,
		savedExpense: Expense,
	) {
		try {
			const restoredExpense = await api<Expense>(
				`/api/expenses/${encodeURIComponent(expenseBeforeEdit.id)}`,
				{
					method: "PATCH",
					body: JSON.stringify({
						description: expenseBeforeEdit.description,
						category: expenseBeforeEdit.category ?? "",
						amountCents: expenseBeforeEdit.amountCents,
						// Sent only when the edit moved it, so an untouched date
						// never meets the server's date checks.
						...(savedExpense.recordedAt !== expenseBeforeEdit.recordedAt
							? { recordedAt: expenseBeforeEdit.recordedAt }
							: {}),
					}),
				},
			);
			replaceExpense(restoredExpense);
			toast(`“${restoredExpense.description}” voltou ao que era.`);
		} catch (error) {
			toast.error(
				`Não foi possível desfazer a edição de “${expenseBeforeEdit.description}”.`,
				{ description: (error as Error).message },
			);
		}
	}

	function handleQuickCategorized(
		updatedExpense: Expense,
		previousCategory: string | null,
	) {
		replaceExpense(updatedExpense);
		toast.success(
			`“${updatedExpense.description}” agora está em ${updatedExpense.category}.`,
			{
				// One tap saves, so one tap undoes a mis-tap.
				action: {
					label: "Desfazer",
					onClick: () =>
						void handleUndoQuickCategory(updatedExpense, previousCategory),
				},
			},
		);
	}

	async function handleUndoQuickCategory(
		categorizedExpense: Expense,
		previousCategory: string | null,
	) {
		try {
			const restoredExpense = await api<Expense>(
				`/api/expenses/${encodeURIComponent(categorizedExpense.id)}`,
				{
					method: "PATCH",
					// An empty category is saved as "Sem categoria".
					body: JSON.stringify({
						description: categorizedExpense.description,
						category: previousCategory ?? "",
					}),
				},
			);
			replaceExpense(restoredExpense);
			toast(
				`“${categorizedExpense.description}” voltou para ${previousCategory ?? uncategorizedLabel}.`,
			);
		} catch (error) {
			toast.error(
				`Não foi possível desfazer a categoria de “${categorizedExpense.description}”.`,
				{ description: (error as Error).message },
			);
		}
	}

	function handleExpenseDeleted(deletedExpense: Expense) {
		// Focus lands on the row that takes the deleted one's place, so the
		// person carries on down the list where they were.
		const rowIds = Array.from(
			document.querySelectorAll<HTMLElement>("[data-expense-row]"),
			(row) => row.dataset.expenseRow,
		);
		const deletedIndex = rowIds.indexOf(deletedExpense.id);
		const neighborRowId =
			deletedIndex === -1
				? undefined
				: (rowIds[deletedIndex + 1] ?? rowIds[deletedIndex - 1]);
		deleteWithUndo(deletedExpense);
		setSheet((current) => ({
			...current,
			isOpen: false,
			returnFocusRowId: neighborRowId,
		}));
	}

	function getReturnFocusTarget() {
		if (sheet.returnFocusRowId) {
			const row = document.querySelector<HTMLElement>(
				`[data-expense-row="${CSS.escape(sheet.returnFocusRowId)}"]`,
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
							errorTitle="Não foi possível carregar suas despesas. Elas continuam guardadas."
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
								{isTelegramConnected ? (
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
						<div className="flex w-full flex-col justify-center gap-2 sm:flex-row">
							{/* With the bot connected, the bot is the first way in. */}
							{isTelegramConnected && currentAccount?.telegramBotUrl && (
								<a
									href={currentAccount.telegramBotUrl}
									target="_blank"
									rel="noreferrer"
									className={buttonVariants({ size: "lg" })}
								>
									<RiTelegram2Line aria-hidden="true" />
									Abrir bot
								</a>
							)}
							<Button
								ref={newExpenseButtonRef}
								size="lg"
								// Connecting Telegram, or opening the bot, is the main action here.
								variant={
									isTelegramConnected && !currentAccount?.telegramBotUrl
										? "default"
										: "outline"
								}
								onClick={handleOpenNewExpense}
							>
								Nova despesa
							</Button>
						</div>
					</Empty>
				</section>
			) : (
				<>
					{isSearching ? (
						<SearchHeader />
					) : (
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
					)}

					{currentAccount && <TelegramStatusStrip account={currentAccount} />}

					{!isSearching && (
						<CategoryBreakdown
							totals={categoryTotals}
							monthTotalCents={monthTotalCents}
							selectedCategory={search.categoria}
							onSelectCategory={handleSelectCategory}
						/>
					)}

					<section
						aria-label="Lançamentos"
						className={cn(
							"flex flex-col gap-4",
							// The phone search scrolls its field to the top; a few results
							// must still leave room for it to stay there.
							isSearching && "max-sm:min-h-svh",
						)}
					>
						{toolbar}

						{isSearching ? (
							<ListSummary
								label={resultsLabel(listedExpenses.length)}
								totalCents={
									listedExpenses.length > 0
										? sumCents(listedExpenses)
										: undefined
								}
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
									totalCents={
										listedExpenses.length > 0
											? sumCents(listedExpenses)
											: undefined
									}
									clearLabel="Ver todas"
									onClear={() => handleSelectCategory(undefined)}
								/>
							)
						)}

						{!isSearching &&
							search.categoria &&
							monthExpenses.length > 0 &&
							listedExpenses.length === 0 && (
								<p className="max-w-prose px-1 text-sm text-pretty">
									{search.categoria === uncategorizedLabel
										? `Tudo categorizado em ${formatMonthName(monthKey)}.`
										: `Nenhum lançamento em ${search.categoria} em ${formatMonthName(monthKey)}.`}
								</p>
							)}

						{isSearching && listedExpenses.length === 0 && (
							<p className="text-muted-foreground max-w-prose px-1 text-sm text-pretty">
								Nada encontrado para “{searchText.trim()}”. A busca procura na
								descrição, na categoria e no valor, sem diferenciar acentos.
								Tente parte de uma palavra ou um valor como 12,50.
							</p>
						)}

						{!isSearching && monthExpenses.length === 0 && (
							<EmptyMonth monthKey={monthKey} latestMonthKey={knownMonths[0]} />
						)}

						{listedExpenses.length > 0 && (
							<ExpenseLedger
								days={days}
								visibleCount={visibleCount}
								showMonthHeadings={isSearching}
								allCategories={categorySuggestions}
								getCategorySuggestions={(expense) =>
									suggestCategoriesFor(
										expense,
										allExpenses,
										categorySuggestions,
									)
								}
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

						{isTelegramConnected && currentAccount?.telegramBotUrl && (
							// A quiet reminder of the bot's format for whoever forgot it.
							<p className="text-muted-foreground border-border flex flex-wrap items-center gap-x-2 border-t px-1 pt-3 text-xs">
								<RiTelegram2Line aria-hidden="true" className="size-3.5" />
								<span>
									No Telegram, mande{" "}
									<code className="bg-muted text-foreground px-1 py-0.5 whitespace-nowrap">
										12,50 Café
									</code>
								</span>
								<span aria-hidden="true">·</span>
								<a
									href={currentAccount.telegramBotUrl}
									target="_blank"
									rel="noreferrer"
									className="text-foreground focus-visible:outline-foreground inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 sm:min-h-9"
								>
									Abrir bot
								</a>
							</p>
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
