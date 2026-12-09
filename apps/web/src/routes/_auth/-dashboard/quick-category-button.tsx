import { Popover } from "@base-ui/react/popover";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiErrorWarningLine } from "@remixicon/react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { Expense } from "./expense";
import { uncategorizedLabel } from "./month";

type QuickCategoryButtonProps = {
	expense: Expense;
	suggestions: string[];
	onCategorized: (updatedExpense: Expense) => void;
};

// Few enough to scan at a glance; the field below covers everything else.
const quickSuggestionCount = 4;

/**
 * Sorting what the bot couldn't classify shouldn't need the full editor:
 * the "Sem categoria" cell opens a picker that saves the category alone.
 */
export function QuickCategoryButton({
	expense,
	suggestions,
	onCategorized,
}: QuickCategoryButtonProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [customCategory, setCustomCategory] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [errorMessage, setErrorMessage] = useState("");

	async function saveCategory(category: string) {
		if (!category.trim() || isSaving) return;
		setIsSaving(true);
		setErrorMessage("");
		try {
			const updatedExpense = await api<Expense>(
				`/api/expenses/${encodeURIComponent(expense.id)}`,
				{
					method: "PATCH",
					body: JSON.stringify({ description: expense.description, category }),
				},
			);
			setIsOpen(false);
			onCategorized(updatedExpense);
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
					setCustomCategory("");
					setErrorMessage("");
				}
			}}
		>
			{/* The pseudo-element widens the touch target without making the row taller. */}
			<Popover.Trigger
				aria-label={`Definir categoria de ${expense.description}`}
				className="text-muted-foreground hover:text-foreground decoration-muted-foreground hover:decoration-foreground focus-visible:outline-foreground data-popup-open:text-foreground relative z-10 italic underline decoration-dashed underline-offset-4 before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] focus-visible:outline-2"
			>
				{uncategorizedLabel}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner
					className="isolate z-50 outline-none"
					sideOffset={4}
					align="start"
					collisionPadding={12}
				>
					<Popover.Popup className="bg-popover text-popover-foreground ring-foreground/10 flex w-72 max-w-[calc(100vw-1.5rem)] flex-col gap-3 rounded-none p-3 shadow-md ring-1 transition-opacity duration-100 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0">
						<Popover.Title className="text-sm font-semibold">
							Categoria de “{expense.description}”
						</Popover.Title>
						<div className="flex flex-wrap gap-2">
							{suggestions.slice(0, quickSuggestionCount).map((category) => (
								<Button
									key={category}
									type="button"
									size="sm"
									variant="outline"
									disabled={isSaving}
									className="min-h-11 tracking-normal normal-case sm:min-h-9"
									onClick={() => void saveCategory(category)}
								>
									{category}
								</Button>
							))}
						</div>
						<form onSubmit={handleCustomSubmit} className="flex gap-2">
							<label
								htmlFor={`quick-category-${expense.id}`}
								className="sr-only"
							>
								Outra categoria
							</label>
							<Input
								id={`quick-category-${expense.id}`}
								placeholder="Outra categoria"
								maxLength={60}
								autoComplete="off"
								readOnly={isSaving}
								className="h-11 text-sm sm:h-9"
								value={customCategory}
								onChange={(event) => setCustomCategory(event.target.value)}
							/>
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
