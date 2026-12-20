import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@fiscal-de-bolso/ui/components/empty";
import { RiTelegram2Line } from "@remixicon/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { LoadState } from "@/components/load-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAccountQuery } from "@/lib/account-query";
import { cn } from "@/lib/utils";
import { CategoryBreakdown } from "./-dashboard/category-breakdown";
import { useDeferredDelete } from "./-dashboard/deferred-delete";
import {
	createSearchMatcher,
	type Expense,
	groupExpensesByDay,
	isRecordedByBot,
	suggestCategories,
	suggestCategoriesFor,
} from "./-dashboard/expense";
import { ExpenseEditor } from "./-dashboard/expense-editor";
import { ExpenseLedger } from "./-dashboard/expense-ledger";
import {
	expensesQueryOptions,
	useUpdateExpense,
} from "./-dashboard/expense-queries";
import { LedgerFooter } from "./-dashboard/ledger-footer";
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
	// See the dashboard layout: warms the cache without blocking.
	loader: ({ context }) => {
		void context.queryClient.prefetchQuery(expensesQueryOptions);
	},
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
const emptyExpenses: Expense[] = [];

type SheetState = {
	/** Bumped on every open so the sheet's form state starts fresh. */
	session: number;
	isOpen: boolean;
	expense?: Expense;
	/** The row focus returns to on close; without one, Nova despesa. */
	returnFocusRowId?: string;
};

function LedgerPage() {
	const account = useAccountQuery();
	const expenses = useQuery(expensesQueryOptions);
	const updateExpense = useUpdateExpense();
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
	const allExpenses = useMemo(() => {
		const rows = expenses.data ?? emptyExpenses;
		return hiddenExpenseIds.size
			? rows.filter(({ id }) => !hiddenExpenseIds.has(id))
			: rows;
	}, [expenses.data, hiddenExpenseIds]);
	const currentMonthKey = monthKeyOf(new Date());
	const monthKey =
		search.mes && search.mes < currentMonthKey ? search.mes : currentMonthKey;
	const isCurrentMonth = monthKey === currentMonthKey;
	const knownMonths = useMemo(
		() => monthsWithExpenses(allExpenses),
		[allExpenses],
	);
	const earliestMonthKey = knownMonths.at(-1);
	const canGoBack =
		earliestMonthKey !== undefined && monthKey > earliestMonthKey;

	const monthExpenses = useMemo(
		() => expensesInMonth(allExpenses, monthKey),
		[allExpenses, monthKey],
	);
	const monthTotalCents = useMemo(
		() => sumCents(monthExpenses),
		[monthExpenses],
	);
	const categoryTotals = useMemo(
		() => totalsByCategory(monthExpenses),
		[monthExpenses],
	);
	const uncategorizedCount =
		categoryTotals.find(({ category }) => category === null)?.expenseCount ?? 0;

	const isSearching = searchText.trim() !== "";
	const listedExpenses = useMemo(
		() =>
			isSearching
				? allExpenses.filter(createSearchMatcher(searchText))
				: search.categoria === undefined
					? monthExpenses
					: monthExpenses.filter((expense) =>
							matchesCategoryFilter(expense, search.categoria),
						),
		[isSearching, allExpenses, searchText, monthExpenses, search.categoria],
	);
	const today = new Date().setHours(0, 0, 0, 0);
	const days = useMemo(
		() => groupExpensesByDay(listedExpenses, new Date(today)),
		[listedExpenses, today],
	);
	const categorySuggestions = useMemo(
		() => suggestCategories(allExpenses),
		[allExpenses],
	);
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

	// The sheet's mutations already put the saved expense in the cache.
	function handleExpenseSaved(savedExpense: Expense, wasNew: boolean) {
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
			const restoredExpense = await updateExpense.mutateAsync({
				id: expenseBeforeEdit.id,
				description: expenseBeforeEdit.description,
				category: expenseBeforeEdit.category ?? "",
				amountCents: expenseBeforeEdit.amountCents,
				// Sent only when the edit moved it, so an untouched date never
				// meets the server's date checks.
				...(savedExpense.recordedAt !== expenseBeforeEdit.recordedAt
					? { recordedAt: expenseBeforeEdit.recordedAt }
					: {}),
			});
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
			await updateExpense.mutateAsync({
				id: categorizedExpense.id,
				description: categorizedExpense.description,
				// An empty category is saved as "Sem categoria".
				category: previousCategory ?? "",
			});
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
							query={expenses}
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

						{listedExpenses.length > 0 && (
							<LedgerFooter
								botUrl={
									isTelegramConnected
										? (currentAccount?.telegramBotUrl ?? undefined)
										: undefined
								}
								hasBotEntries={listedExpenses.some(isRecordedByBot)}
							/>
						)}
					</section>
					{/* Keeps the last rows clear of the docked phone button. */}
					<div aria-hidden="true" className="h-16 sm:hidden" />
				</>
			)}

			<ExpenseEditor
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
