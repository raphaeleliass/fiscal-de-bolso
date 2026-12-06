import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiErrorWarningLine } from "@remixicon/react";
import { useBlocker } from "@tanstack/react-router";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import {
	centsToAmountInput,
	type Expense,
	formatCurrency,
	formatFullDateTime,
	parseAmountToCents,
} from "./expense";
import { useMediaQuery } from "./use-media-query";

type ExpenseSheetProps = {
	isOpen: boolean;
	/** The expense being edited; omitted when creating a new one. */
	expense?: Expense;
	onClose: () => void;
	onSaved: (savedExpense: Expense, wasNew: boolean) => void;
	onDeleted: (deletedExpense: Expense) => void;
	/** Where focus lands after the sheet closes (the row, or "Nova despesa"). */
	getReturnFocusTarget: () => HTMLElement | null;
};

type SheetStatus = "editing" | "saving" | "confirming-delete" | "deleting";

const createExpenseId = () =>
	Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
		part.toString(16).padStart(8, "0"),
	).join("");

export function ExpenseSheet({
	isOpen,
	expense,
	onClose,
	onSaved,
	onDeleted,
	getReturnFocusTarget,
}: ExpenseSheetProps) {
	const isNew = !expense;
	const isWideScreen = useMediaQuery("(min-width: 640px)");
	const [newExpenseId] = useState(createExpenseId);
	const [amount, setAmount] = useState(
		expense ? centsToAmountInput(expense.amountCents) : "",
	);
	const [description, setDescription] = useState(expense?.description ?? "");
	const [category, setCategory] = useState(expense?.category ?? "");
	const [status, setStatus] = useState<SheetStatus>("editing");
	const [errorMessage, setErrorMessage] = useState("");
	const [isAmountInvalid, setIsAmountInvalid] = useState(false);
	const amountInputRef = useRef<HTMLInputElement>(null);
	const titleRef = useRef<HTMLHeadingElement>(null);

	const hasChanges =
		amount !== (expense ? centsToAmountInput(expense.amountCents) : "") ||
		description !== (expense?.description ?? "") ||
		category !== (expense?.category ?? "");
	const isBusy = status === "saving" || status === "deleting";

	const confirmDiscard = () =>
		!hasChanges || window.confirm("Descartar as alterações desta despesa?");

	useBlocker({
		shouldBlockFn: () => isOpen && (isBusy || !confirmDiscard()),
		enableBeforeUnload: isOpen && (hasChanges || isBusy),
	});

	function handleOpenChange(nextIsOpen: boolean) {
		if (nextIsOpen || isBusy) return;
		if (confirmDiscard()) onClose();
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isBusy) return;
		const amountCents = parseAmountToCents(amount);
		if (!amountCents) {
			setIsAmountInvalid(true);
			setErrorMessage("Informe um valor maior que zero, como 12,50.");
			amountInputRef.current?.focus();
			return;
		}
		if (!description.trim()) {
			setErrorMessage("Informe uma descrição, como Café ou Mercado.");
			return;
		}
		setStatus("saving");
		setErrorMessage("");
		try {
			const savedExpense = await api<Expense>(
				isNew
					? "/api/expenses"
					: `/api/expenses/${encodeURIComponent(expense.id)}`,
				{
					method: isNew ? "POST" : "PATCH",
					body: JSON.stringify({
						...(isNew ? { id: newExpenseId } : {}),
						description,
						category,
						amountCents,
					}),
				},
			);
			onSaved(savedExpense, isNew);
		} catch (error) {
			setErrorMessage((error as Error).message);
			setStatus("editing");
		}
	}

	async function handleDelete() {
		if (!expense || isBusy) return;
		setStatus("deleting");
		setErrorMessage("");
		try {
			await api(`/api/expenses/${encodeURIComponent(expense.id)}`, {
				method: "DELETE",
			});
			onDeleted(expense);
		} catch (error) {
			setErrorMessage((error as Error).message);
			setStatus("confirming-delete");
		}
	}

	return (
		<Sheet open={isOpen} onOpenChange={handleOpenChange}>
			<SheetContent
				side={isWideScreen ? "right" : "bottom"}
				initialFocus={isNew ? amountInputRef : titleRef}
				finalFocus={getReturnFocusTarget}
				className="data-[side=bottom]:max-h-[92dvh] data-[side=bottom]:overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md"
			>
				<SheetHeader className="gap-2 p-5 pr-16 sm:p-6 sm:pr-16">
					<SheetTitle
						ref={titleRef}
						tabIndex={-1}
						className="text-base tracking-normal normal-case focus-visible:outline-none"
					>
						{isNew ? "Nova despesa" : "Editar despesa"}
					</SheetTitle>
					<SheetDescription>
						{expense
							? `Registrada em ${formatFullDateTime(expense.recordedAt)}.`
							: "Entra no histórico com a data e o horário de agora."}
					</SheetDescription>
				</SheetHeader>

				<form
					noValidate
					onSubmit={handleSubmit}
					className="flex flex-1 flex-col gap-6 px-5 pb-5 sm:px-6 sm:pb-6"
				>
					<FieldGroup>
						<Field>
							<FieldLabel htmlFor="expense-amount">Valor (R$)</FieldLabel>
							<Input
								ref={amountInputRef}
								id="expense-amount"
								name="amount"
								variant="comfortable"
								inputMode="decimal"
								autoComplete="off"
								required
								maxLength={12}
								placeholder="0,00"
								readOnly={isBusy}
								aria-invalid={isAmountInvalid || undefined}
								aria-describedby="expense-sheet-feedback"
								className="font-heading text-lg tabular-nums"
								value={amount}
								onChange={(event) => {
									setAmount(event.target.value);
									setIsAmountInvalid(false);
								}}
							/>
						</Field>
						<Field>
							<FieldLabel htmlFor="expense-description">Descrição</FieldLabel>
							<Input
								id="expense-description"
								variant="comfortable"
								required
								maxLength={200}
								readOnly={isBusy}
								value={description}
								onChange={(event) => setDescription(event.target.value)}
							/>
						</Field>
						<Field>
							<FieldLabel htmlFor="expense-category">Categoria</FieldLabel>
							<Input
								id="expense-category"
								variant="comfortable"
								maxLength={60}
								readOnly={isBusy}
								aria-describedby="expense-category-help"
								value={category}
								onChange={(event) => setCategory(event.target.value)}
							/>
							<FieldDescription id="expense-category-help">
								Opcional. Ex.: Alimentação, Transporte.
							</FieldDescription>
						</Field>
					</FieldGroup>

					<p
						id="expense-sheet-feedback"
						aria-live="polite"
						className="text-destructive flex items-start gap-2 text-sm empty:hidden"
					>
						{errorMessage ? (
							<>
								<RiErrorWarningLine
									aria-hidden="true"
									className="mt-0.5 size-4 shrink-0"
								/>
								<span>{errorMessage}</span>
							</>
						) : null}
					</p>

					{status === "confirming-delete" || status === "deleting" ? (
						<DeleteConfirmation
							expense={expense}
							isDeleting={status === "deleting"}
							onConfirm={handleDelete}
							onCancel={() => setStatus("editing")}
						/>
					) : (
						<div className="mt-auto flex flex-col gap-3">
							<div className="grid grid-cols-2 gap-3">
								<Button type="submit" size="lg" disabled={isBusy}>
									{status === "saving" ? "Salvando…" : "Salvar"}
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
									onClick={() => setStatus("confirming-delete")}
								>
									Excluir despesa
								</Button>
							)}
						</div>
					)}
				</form>
			</SheetContent>
		</Sheet>
	);
}

type DeleteConfirmationProps = {
	expense?: Expense;
	isDeleting: boolean;
	onConfirm: () => void;
	onCancel: () => void;
};

function DeleteConfirmation({
	expense,
	isDeleting,
	onConfirm,
	onCancel,
}: DeleteConfirmationProps) {
	if (!expense) return null;
	return (
		<fieldset
			aria-labelledby="expense-delete-question"
			className="border-destructive/40 mt-auto flex flex-col gap-3 border p-4"
		>
			<p id="expense-delete-question" className="text-sm">
				Excluir <strong>{expense.description}</strong> (
				{formatCurrency(expense.amountCents)})? Não dá para desfazer.
			</p>
			<div className="grid grid-cols-2 gap-3">
				<Button
					type="button"
					size="lg"
					variant="destructive"
					disabled={isDeleting}
					onClick={onConfirm}
				>
					{isDeleting ? "Excluindo…" : "Excluir"}
				</Button>
				<Button
					type="button"
					size="lg"
					variant="outline"
					disabled={isDeleting}
					onClick={onCancel}
				>
					Manter
				</Button>
			</div>
		</fieldset>
	);
}
