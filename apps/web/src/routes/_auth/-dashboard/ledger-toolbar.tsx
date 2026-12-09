import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiAddLine, RiCloseLine, RiSearchLine } from "@remixicon/react";
import { type Ref, type RefObject, useLayoutEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "./use-media-query";

type LedgerToolbarProps = {
	searchText: string;
	onSearchTextChange: (searchText: string) => void;
	searchInputRef: RefObject<HTMLInputElement | null>;
	newExpenseButtonRef: Ref<HTMLButtonElement>;
	isNewExpenseDisabled: boolean;
	onNewExpense: () => void;
};

export function LedgerToolbar({
	searchText,
	onSearchTextChange,
	searchInputRef,
	newExpenseButtonRef,
	isNewExpenseDisabled,
	onNewExpense,
}: LedgerToolbarProps) {
	// Docked on phones, the button is the page's main action and gets the
	// solid style; next to the search on wider screens it stays quiet.
	const isWideScreen = useMediaQuery("(min-width: 640px)");

	// Starting or ending a search swaps the month summary above the field for
	// a shorter header. The page scrolls by the same amount, so the field
	// stays where the person is typing instead of jumping up the screen.
	const isSearching = searchText.trim() !== "";
	const fieldTopBeforeChange = useRef<number | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when the content above the field changes
	useLayoutEffect(() => {
		const fieldTopBefore = fieldTopBeforeChange.current;
		const field = searchInputRef.current;
		fieldTopBeforeChange.current = null;
		if (fieldTopBefore === null || !field) return;
		const fieldMovement = field.getBoundingClientRect().top - fieldTopBefore;
		if (fieldMovement !== 0) window.scrollBy(0, fieldMovement);
	}, [isSearching]);

	function changeSearchText(nextSearchText: string) {
		const field = searchInputRef.current;
		if (field) fieldTopBeforeChange.current = field.getBoundingClientRect().top;
		onSearchTextChange(nextSearchText);
	}

	// On phones the keyboard covers half the screen; bring the field and the
	// results under it to the top as soon as it is touched.
	function handleSearchFocus() {
		if (isWideScreen) return;
		searchInputRef.current?.scrollIntoView({ block: "start" });
	}

	function handleSearchClear() {
		changeSearchText("");
		// Keep the person in the field so they can type the next search.
		searchInputRef.current?.focus();
	}

	return (
		<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div className="relative w-full sm:max-w-sm">
				<label htmlFor="expense-search" className="sr-only">
					Buscar em todos os meses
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
					placeholder="Buscar em todos os meses"
					aria-keyshortcuts="/"
					// The browser's own clear control is replaced by the button below,
					// which matches the field and has a proper touch target.
					className="scroll-mt-4 pr-11 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
					value={searchText}
					onFocus={handleSearchFocus}
					onChange={(event) => changeSearchText(event.target.value)}
				/>
				{searchText ? (
					<Button
						type="button"
						variant="ghost"
						size="icon-lg"
						aria-label="Apagar o texto da busca"
						onClick={handleSearchClear}
						className="text-muted-foreground absolute inset-y-0 right-1 my-auto"
					>
						<RiCloseLine aria-hidden="true" />
					</Button>
				) : (
					<kbd className="border-border text-muted-foreground pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 border px-1.5 text-xs sm:block">
						/
					</kbd>
				)}
			</div>
			{/* On phones the button docks to the bottom edge, within thumb reach. */}
			<div className="bg-background/95 border-border fixed inset-x-0 bottom-0 z-30 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:static sm:z-auto sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
				<Button
					ref={newExpenseButtonRef}
					size="lg"
					variant={isWideScreen ? "outline" : "default"}
					disabled={isNewExpenseDisabled}
					onClick={onNewExpense}
					className="w-full sm:w-auto"
				>
					<RiAddLine aria-hidden="true" />
					Nova despesa
				</Button>
			</div>
		</div>
	);
}
