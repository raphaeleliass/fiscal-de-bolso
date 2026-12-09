import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiAddLine, RiCloseLine, RiSearchLine } from "@remixicon/react";
import type { Ref, RefObject } from "react";
import { Button } from "@/components/ui/button";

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
	function handleSearchClear() {
		onSearchTextChange("");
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
					className="pr-11 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
					value={searchText}
					onChange={(event) => onSearchTextChange(event.target.value)}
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
					variant="outline"
					disabled={isNewExpenseDisabled}
					onClick={onNewExpense}
					className="max-sm:bg-primary max-sm:text-primary-foreground max-sm:hover:bg-primary/80 w-full max-sm:border-transparent sm:w-auto"
				>
					<RiAddLine aria-hidden="true" />
					Nova despesa
				</Button>
			</div>
		</div>
	);
}
