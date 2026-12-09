import { Popover } from "@base-ui/react/popover";
import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { CategoryInput } from "./category-input";
import type { Expense } from "./expense";
import { uncategorizedLabel } from "./month";

type QuickCategoryButtonProps = {
	expense: Expense;
	/** Most likely first, for this expense. */
	suggestions: string[];
	/** Every known category, offered as the person types another one. */
	allCategories: string[];
	onCategorized: (
		updatedExpense: Expense,
		previousCategory: string | null,
	) => void;
};

// Few enough to scan at a glance; the field below covers everything else.
const quickSuggestionCount = 4;
const triggerSelector = "[data-category-trigger]";

/**
 * Sorting or fixing what the bot classified shouldn't need the full editor:
 * every category cell opens a picker that saves the category alone.
 */
export function QuickCategoryButton({
	expense,
	suggestions,
	allCategories,
	onCategorized,
}: QuickCategoryButtonProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [customCategory, setCustomCategory] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const triggerRef = useRef<HTMLButtonElement>(null);
	const hasJustSaved = useRef(false);
	const currentCategory = expense.category;
	const chips = [
		...new Set([...(currentCategory ? [currentCategory] : []), ...suggestions]),
	].slice(0, quickSuggestionCount);

	// A saved row can leave the list (inside the "Sem categoria" filter), taking
	// its trigger with it. Focus then moves to the trigger that took its place,
	// so working through the list by keyboard keeps its position.
	function restoreFocusAfterSave(triggerIndexBefore: number) {
		window.setTimeout(() => {
			if (triggerRef.current?.isConnected) {
				triggerRef.current.focus();
				return;
			}
			const triggers = [
				...document.querySelectorAll<HTMLElement>(triggerSelector),
			];
			const nextTarget =
				triggers[triggerIndexBefore] ??
				triggers[triggerIndexBefore - 1] ??
				document.getElementById("expense-search");
			nextTarget?.focus();
		}, 0);
	}

	async function saveCategory(category: string) {
		if (!category.trim() || isSaving) return;
		if (category === currentCategory) {
			setIsOpen(false);
			return;
		}
		setIsSaving(true);
		setErrorMessage("");
		const triggerIndexBefore = [
			...document.querySelectorAll(triggerSelector),
		].indexOf(triggerRef.current as Element);
		try {
			const updatedExpense = await api<Expense>(
				`/api/expenses/${encodeURIComponent(expense.id)}`,
				{
					method: "PATCH",
					body: JSON.stringify({ description: expense.description, category }),
				},
			);
			hasJustSaved.current = true;
			setIsOpen(false);
			onCategorized(updatedExpense, currentCategory);
			restoreFocusAfterSave(triggerIndexBefore);
		} catch (error) {
			setErrorMessage((error as Error).message);
		} finally {
			setIsSaving(false);
		}
	}

	function handleCustomSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		void saveCategory(customCategory);
	}

	return (
		<Popover.Root
			open={isOpen}
			onOpenChange={(nextIsOpen) => {
				setIsOpen(nextIsOpen);
				if (nextIsOpen) {
					hasJustSaved.current = false;
					setCustomCategory("");
					setErrorMessage("");
				}
			}}
		>
			{/* The pseudo-element widens the touch target without making the row taller. */}
			<Popover.Trigger
				ref={triggerRef}
				data-category-trigger=""
				aria-label={
					currentCategory
						? `Alterar categoria de ${expense.description}, atual: ${currentCategory}`
						: `Definir categoria de ${expense.description}`
				}
				className={`hover:text-foreground focus-visible:outline-foreground data-popup-open:text-foreground relative z-10 min-w-0 truncate text-left underline-offset-4 before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] focus-visible:outline-2 ${
					currentCategory
						? "decoration-muted-foreground hover:underline"
						: "text-muted-foreground decoration-muted-foreground hover:decoration-foreground italic underline decoration-dashed"
				}`}
			>
				{currentCategory ?? uncategorizedLabel}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner
					className="isolate z-50 outline-none"
					sideOffset={4}
					align="start"
					collisionPadding={12}
				>
					<Popover.Popup
						// After a save, focus is placed by restoreFocusAfterSave.
						finalFocus={() => !hasJustSaved.current}
						className="bg-popover text-popover-foreground ring-foreground/10 flex w-72 max-w-[calc(100vw-1.5rem)] flex-col gap-3 rounded-none p-3 shadow-md ring-1 transition-opacity duration-100 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0"
					>
						<Popover.Title className="text-sm font-semibold">
							Categoria de “{expense.description}”
						</Popover.Title>
						<div className="flex flex-wrap gap-2">
							{chips.map((category) => {
								const isCurrent = category === currentCategory;
								return (
									<Button
										key={category}
										type="button"
										size="sm"
										variant={isCurrent ? "secondary" : "outline"}
										aria-pressed={isCurrent}
										disabled={isSaving}
										className="min-h-11 tracking-normal normal-case sm:min-h-9"
										onClick={() => void saveCategory(category)}
									>
										{isCurrent && <RiCheckLine aria-hidden="true" />}
										{category}
									</Button>
								);
							})}
						</div>
						<form onSubmit={handleCustomSubmit} className="flex gap-2">
							<label
								htmlFor={`quick-category-${expense.id}`}
								className="sr-only"
							>
								Outra categoria
							</label>
							<div className="min-w-0 flex-1">
								<CategoryInput
									id={`quick-category-${expense.id}`}
									size="compact"
									placeholder="Outra categoria"
									suggestions={allCategories}
									readOnly={isSaving}
									value={customCategory}
									onValueChange={setCustomCategory}
								/>
							</div>
							<Button
								type="submit"
								size="sm"
								disabled={isSaving || !customCategory.trim()}
								className="min-h-11 sm:min-h-9"
							>
								{isSaving ? "Salvando…" : "Salvar"}
							</Button>
						</form>
						{errorMessage && (
							<p
								role="alert"
								className="text-destructive flex items-start gap-2 text-xs"
							>
								<RiErrorWarningLine
									aria-hidden="true"
									className="mt-0.5 size-3.5 shrink-0"
								/>
								{errorMessage}
							</p>
						)}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
