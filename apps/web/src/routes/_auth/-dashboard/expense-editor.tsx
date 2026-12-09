import { zodResolver } from "@hookform/resolvers/zod";
import { RiErrorWarningLine, RiTelegram2Line } from "@remixicon/react";
import { useBlocker } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { InlineConfirm } from "@/components/inline-confirm";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { SheetContent } from "@/components/ui/sheet";
import { setBottomEdgeCovered } from "@/lib/toast-placement";
import { type Expense, isRecordedByBot } from "./expense";
import { ExpenseFormFields } from "./expense-form-fields";
import {
	createExpenseFormSchema,
	type ExpenseFormOutput,
	type ExpenseFormValues,
	initialExpenseFormValues,
} from "./expense-form-schema";
import { useCreateExpense, useUpdateExpense } from "./expense-queries";
import { useMediaQuery } from "./use-media-query";

type ExpenseEditorProps = {
	isOpen: boolean;
	/** The expense being edited; omitted when creating a new one. */
	expense?: Expense;
	/** Categories to offer, most relevant first. */
	categorySuggestions: string[];
	onClose: () => void;
	onSaved: (savedExpense: Expense, wasNew: boolean) => void;
	onDeleted: (deletedExpense: Expense) => void;
	/** Where focus lands after the editor closes (the row, or "Nova despesa"). */
	getReturnFocusTarget: () => HTMLElement | null;
};

const createExpenseId = () =>
	Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
		part.toString(16).padStart(8, "0"),
	).join("");

/**
 * Creates or edits one expense. On phones it is a bottom sheet, within thumb
 * reach and steady when the keyboard opens; on wider screens, a centered
 * dialog. Both are the same Base UI dialog underneath.
 */
export function ExpenseEditor({
	isOpen,
	expense,
	categorySuggestions,
	onClose,
	onSaved,
	onDeleted,
	getReturnFocusTarget,
}: ExpenseEditorProps) {
	const isNew = !expense;
	const isWideScreen = useMediaQuery("(min-width: 640px)");
	const isBottomSheetOpen = isOpen && !isWideScreen;
	useEffect(() => {
		if (!isBottomSheetOpen) return;
		setBottomEdgeCovered(true);
		return () => setBottomEdgeCovered(false);
	}, [isBottomSheetOpen]);

	const [newExpenseId] = useState(createExpenseId);
	const createExpense = useCreateExpense();
	const updateExpense = useUpdateExpense();
	const [startingValues] = useState(() => initialExpenseFormValues(expense));
	const [schema] = useState(() =>
		createExpenseFormSchema(startingValues.recordedAt),
	);
	const form = useForm<ExpenseFormValues, unknown, ExpenseFormOutput>({
		resolver: zodResolver(schema),
		defaultValues: startingValues,
	});
	const hasChanges = form.formState.isDirty;
	const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
	const [serverError, setServerError] = useState("");
	const amountInputRef = useRef<HTMLInputElement>(null);
	const titleRef = useRef<HTMLHeadingElement>(null);
	const isBusy = createExpense.isPending || updateExpense.isPending;

	// Leaving through a link or the back button asks in place, like closing.
	const navigationBlocker = useBlocker({
		shouldBlockFn: () => isOpen && (hasChanges || isBusy),
		enableBeforeUnload: isOpen && (hasChanges || isBusy),
		withResolver: true,
	});

	function handleOpenChange(nextIsOpen: boolean) {
		if (nextIsOpen || isBusy) return;
		if (hasChanges) setIsConfirmingDiscard(true);
		else onClose();
	}

	async function saveExpense(output: ExpenseFormOutput) {
		setServerError("");
		const input = {
			description: output.description,
			category: output.category,
			amountCents: output.amount,
			// Untouched, a new expense takes the server's "now" and an edited one
			// keeps its exact original time.
			...(output.recordedAt ? { recordedAt: output.recordedAt } : {}),
		};
		try {
			const savedExpense = isNew
				? await createExpense.mutateAsync({ id: newExpenseId, ...input })
				: await updateExpense.mutateAsync({ id: expense.id, ...input });
			onSaved(savedExpense, isNew);
		} catch (error) {
			setServerError((error as Error).message);
		}
	}

	const content = (
		<>
			<DialogHeader className="gap-2 p-5 pr-16 sm:p-6 sm:pr-16">
				<DialogTitle
					ref={titleRef}
					tabIndex={-1}
					className="text-base tracking-normal normal-case focus-visible:outline-none"
				>
					{isNew ? "Nova despesa" : "Editar despesa"}
				</DialogTitle>
				<DialogDescription className="text-pretty">
					{isNew ? (
						"Se o gasto foi em outro dia, ajuste a data."
					) : isRecordedByBot(expense) ? (
						// Fixing what the bot got wrong is the main reason to open an entry.
						<>
							<RiTelegram2Line
								aria-hidden="true"
								className="mr-1.5 inline size-3.5 align-[-0.125em]"
							/>
							Registrada pelo Telegram. Corrija o que o bot entendeu errado,
							inclusive a data.
						</>
					) : (
						"Corrija qualquer campo, inclusive a data."
					)}
				</DialogDescription>
			</DialogHeader>

			<form
				noValidate
				onSubmit={form.handleSubmit(saveExpense)}
				className="flex flex-1 flex-col gap-6 px-5 pb-5 sm:px-6 sm:pb-6"
			>
				<ExpenseFormFields
					form={form}
					categorySuggestions={categorySuggestions}
					isBusy={isBusy}
					amountInputRef={amountInputRef}
				/>

				<p
					aria-live="polite"
					className="text-destructive flex items-start gap-2 text-sm empty:hidden"
				>
					{serverError ? (
						<>
							<RiErrorWarningLine
								aria-hidden="true"
								className="mt-0.5 size-4 shrink-0"
							/>
							<span>{serverError}</span>
						</>
					) : null}
				</p>

				{navigationBlocker.status === "blocked" ? (
					<InlineConfirm
						question="Sair sem salvar as alterações desta despesa?"
						tone="destructive"
						confirmLabel="Descartar"
						cancelLabel="Voltar"
						onConfirm={navigationBlocker.proceed}
						onCancel={navigationBlocker.reset}
					/>
				) : isConfirmingDiscard ? (
					<InlineConfirm
						question="Descartar as alterações desta despesa?"
						tone="destructive"
						confirmLabel="Descartar"
						cancelLabel="Voltar"
						onConfirm={onClose}
						onCancel={() => setIsConfirmingDiscard(false)}
					/>
				) : (
					<div className="flex flex-col gap-3">
						<div className="grid grid-cols-2 gap-3">
							<Button type="submit" size="lg" disabled={isBusy}>
								{isBusy ? "Salvando…" : "Salvar"}
							</Button>
							<Button
								type="button"
								size="lg"
								variant="outline"
								disabled={isBusy}
								onClick={() => handleOpenChange(false)}
							>
								Cancelar
							</Button>
						</div>
						{!isNew && (
							<Button
								type="button"
								size="lg"
								variant="ghost"
								className="text-destructive self-start px-0 hover:bg-transparent hover:underline"
								disabled={isBusy}
								// Deleting can be undone from the toast, so it asks nothing here.
								onClick={() => onDeleted(expense)}
							>
								Excluir despesa
							</Button>
						)}
					</div>
				)}
			</form>
		</>
	);

	const focusProps = {
		initialFocus: isNew ? amountInputRef : titleRef,
		finalFocus: getReturnFocusTarget,
	};

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			{isWideScreen ? (
				<DialogContent
					{...focusProps}
					className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-y-auto p-0 sm:max-w-md"
				>
					{content}
				</DialogContent>
			) : (
				<SheetContent
					{...focusProps}
					side="bottom"
					className="max-h-[92dvh] overflow-y-auto"
				>
					{content}
				</SheetContent>
			)}
		</Dialog>
	);
}
