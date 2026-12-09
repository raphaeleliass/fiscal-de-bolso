import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from "@/components/ui/popover";
import { api } from "@/lib/api";
import { type CategoryOrigin, CategorySelect } from "./category-select";
import type { Expense } from "./expense";
import { uncategorizedLabel } from "./month";

type QuickCategoryButtonProps = {
	expense: Expense;
	/** Most likely first, for this expense. */
	suggestions: string[];
	/** Every known category, listed under "Outra categoria". */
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
	const [isTypingCustom, setIsTypingCustom] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");
	const triggerRef = useRef<HTMLButtonElement>(null);
	const hasJustSaved = useRef(false);
	const currentCategory = expense.category;
	const chips = [
		...new Set([...(currentCategory ? [currentCategory] : []), ...suggestions]),
	].slice(0, quickSuggestionCount);
	const otherCategories = allCategories.filter(
		(category) => !chips.includes(category),
	);

	// Picking from the list saves at once, like a chip; a typed name waits
	// for Salvar.
	function handleOtherCategoryChange(category: string, origin: CategoryOrigin) {
		if (origin === "list") void saveCategory(category);
		else setCustomCategory(category);
	}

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
		<Popover
			open={isOpen}
			onOpenChange={(nextIsOpen) => {
				setIsOpen(nextIsOpen);
				if (nextIsOpen) {
					hasJustSaved.current = false;
					setCustomCategory("");
					setIsTypingCustom(false);
					setErrorMessage("");
				}
			}}
		>
			{/* The pseudo-element widens the touch target without making the row taller. */}
			<PopoverTrigger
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
			</PopoverTrigger>
			<PopoverContent
				align="start"
				collisionPadding={12}
				// After a save, focus is placed by restoreFocusAfterSave.
				finalFocus={() => !hasJustSaved.current}
				className="max-w-[calc(100vw-1.5rem)] gap-3 p-3"
			>
				<PopoverTitle className="text-sm font-semibold normal-case">
					Categoria de “{expense.description}”
				</PopoverTitle>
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
				<form onSubmit={handleCustomSubmit} className="flex items-start gap-2">
					<label htmlFor={`quick-category-${expense.id}`} className="sr-only">
						Outra categoria
					</label>
					<div className="min-w-0 flex-1">
						<CategorySelect
							id={`quick-category-${expense.id}`}
							size="compact"
							placeholder="Outra categoria"
							categories={otherCategories}
							disabled={isSaving}
							value={customCategory}
							onValueChange={handleOtherCategoryChange}
							onTypingChange={setIsTypingCustom}
						/>
					</div>
					{isTypingCustom && (
						<Button
							type="submit"
							size="sm"
							disabled={isSaving || !customCategory.trim()}
							className="min-h-11 sm:min-h-9"
						>
							{isSaving ? "Salvando…" : "Salvar"}
						</Button>
					)}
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
			</PopoverContent>
		</Popover>
	);
}
