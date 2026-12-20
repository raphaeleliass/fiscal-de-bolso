import { zodResolver } from "@hookform/resolvers/zod";
import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from "@/components/ui/popover";
import { type CategoryOrigin, CategorySelect } from "./category-select";
import type { Expense } from "./expense";
import { useUpdateExpense } from "./expense-queries";
import { uncategorizedLabel } from "./month";

type QuickCategoryButtonProps = {
	expense: Expense;
	/** Most likely first, for this expense. */
	getCategorySuggestions: (expense: Expense) => string[];
	/** Every known category, listed under "Outra categoria". */
	allCategories: string[];
	onCategorized: (
		updatedExpense: Expense,
		previousCategory: string | null,
	) => void;
};

// Few enough to scan at a glance; the field below covers everything else.
const quickSuggestionCount = 4;

const newCategorySchema = z.object({
	category: z
		.string()
		.trim()
		.min(1, "Informe o nome da categoria.")
		.max(60, "Use até 60 caracteres."),
});

type NewCategoryValues = z.infer<typeof newCategorySchema>;
const triggerSelector = "[data-category-trigger]";

/**
 * Sorting or fixing what the bot classified shouldn't need the full editor:
 * every category cell opens a picker that saves the category alone.
 */
export function QuickCategoryButton({
	expense,
	getCategorySuggestions,
	allCategories,
	onCategorized,
}: QuickCategoryButtonProps) {
	const [isOpen, setIsOpen] = useState(false);
	const newCategoryForm = useForm<NewCategoryValues>({
		resolver: zodResolver(newCategorySchema),
		defaultValues: { category: "" },
	});
	const customCategory = useWatch({
		control: newCategoryForm.control,
		name: "category",
	});
	const customCategoryError =
		newCategoryForm.formState.errors.category?.message;
	const [isTypingCustom, setIsTypingCustom] = useState(false);
	const updateExpense = useUpdateExpense();
	const isSaving = updateExpense.isPending;
	const [errorMessage, setErrorMessage] = useState("");
	const triggerRef = useRef<HTMLButtonElement>(null);
	const hasJustSaved = useRef(false);
	const currentCategory = expense.category;
	const chips = isOpen
		? [
				...new Set([
					...(currentCategory ? [currentCategory] : []),
					...getCategorySuggestions(expense),
				]),
			].slice(0, quickSuggestionCount)
		: [];
	const otherCategories = isOpen
		? allCategories.filter((category) => !chips.includes(category))
		: [];

	// Picking from the list saves at once, like a chip; a typed name waits
	// for Salvar.
	function handleOtherCategoryChange(category: string, origin: CategoryOrigin) {
		if (origin === "list") void saveCategory(category);
		else
			newCategoryForm.setValue("category", category, {
				shouldValidate: newCategoryForm.formState.isSubmitted,
			});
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
		setErrorMessage("");
		const triggerIndexBefore = [
			...document.querySelectorAll(triggerSelector),
		].indexOf(triggerRef.current as Element);
		try {
			const updatedExpense = await updateExpense.mutateAsync({
				id: expense.id,
				description: expense.description,
				category,
			});
			hasJustSaved.current = true;
			setIsOpen(false);
			onCategorized(updatedExpense, currentCategory);
			restoreFocusAfterSave(triggerIndexBefore);
		} catch (error) {
			setErrorMessage((error as Error).message);
		}
	}

	function handleNewCategorySubmit({ category }: NewCategoryValues) {
		void saveCategory(category);
	}

	return (
		<Popover
			open={isOpen}
			onOpenChange={(nextIsOpen) => {
				setIsOpen(nextIsOpen);
				if (nextIsOpen) {
					hasJustSaved.current = false;
					newCategoryForm.reset();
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
				<form
					onSubmit={newCategoryForm.handleSubmit(handleNewCategorySubmit)}
					noValidate
					className="flex items-start gap-2"
				>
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
				{(customCategoryError ?? errorMessage) && (
					<p
						role="alert"
						className="text-destructive flex items-start gap-2 text-xs"
					>
						<RiErrorWarningLine
							aria-hidden="true"
							className="mt-0.5 size-3.5 shrink-0"
						/>
						{customCategoryError ?? errorMessage}
					</p>
				)}
			</PopoverContent>
		</Popover>
	);
}
