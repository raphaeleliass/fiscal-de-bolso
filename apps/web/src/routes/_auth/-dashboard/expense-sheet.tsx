import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiErrorWarningLine, RiTelegram2Line } from "@remixicon/react";
import { useBlocker } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { InlineConfirm } from "@/components/inline-confirm";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { setBottomEdgeCovered } from "@/lib/toast-placement";
import { CategorySelect } from "./category-select";
import {
	centsToAmountInput,
	combineDateAndTime,
	type Expense,
	formatCurrency,
	isRecordedByBot,
	localDayKey,
	localTimeKey,
	parseAmountToCents,
} from "./expense";
import { useCreateExpense, useUpdateExpense } from "./expense-queries";
import { RecordedAtField, type RecordedAtValue } from "./recorded-at-field";
import { useMediaQuery } from "./use-media-query";

type ExpenseSheetProps = {
	isOpen: boolean;
	/** The expense being edited; omitted when creating a new one. */
	expense?: Expense;
	/** Categories to offer, most relevant first. */
	categorySuggestions: string[];
	onClose: () => void;
	onSaved: (savedExpense: Expense, wasNew: boolean) => void;
	onDeleted: (deletedExpense: Expense) => void;
	/** Where focus lands after the sheet closes (the row, or "Nova despesa"). */
	getReturnFocusTarget: () => HTMLElement | null;
};

type SheetStatus = "editing" | "saving" | "confirming-discard";

type FormValues = {
	amount: string;
	description: string;
	category: string;
	recordedAt: RecordedAtValue;
};

type FieldErrors = Partial<
	Record<"amount" | "description" | "recordedAt", string>
>;

// The browser and server clocks can differ by a little; the server allows
// the same few minutes before calling a date "in the future".
const futureToleranceMs = 5 * 60 * 1000;

const createExpenseId = () =>
	Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
		part.toString(16).padStart(8, "0"),
	).join("");

function initialValues(expense?: Expense): FormValues {
	const recordedAt = expense ? new Date(expense.recordedAt) : new Date();
	return {
		amount: expense ? centsToAmountInput(expense.amountCents) : "",
		description: expense?.description ?? "",
		category: expense?.category ?? "",
		recordedAt: {
			dayKey: localDayKey(recordedAt),
			timeKey: localTimeKey(recordedAt),
		},
	};
}

function validate(
	values: FormValues,
	{ hasRecordedAtChanged }: { hasRecordedAtChanged: boolean },
) {
	const errors: FieldErrors = {};
	const amountCents = parseAmountToCents(values.amount);
	if (amountCents === null)
		errors.amount = values.amount.trim()
			? "Não entendi esse valor. Use o formato 12,50 ou 1.234,56."
			: "Informe o valor, como 12,50.";
	else if (amountCents === 0)
		errors.amount = "Informe um valor maior que zero.";
	if (!values.description.trim())
		errors.description = "Informe uma descrição, como Café ou Mercado.";
	const recordedAt = combineDateAndTime(
		values.recordedAt.dayKey,
		values.recordedAt.timeKey,
	);
	if (!recordedAt) errors.recordedAt = "Informe a data e o horário do gasto.";
	// An untouched date is kept as it was, even one a clock put ahead.
	else if (
		hasRecordedAtChanged &&
		recordedAt.getTime() > Date.now() + futureToleranceMs
	)
		errors.recordedAt = "A data não pode estar no futuro.";
	return { errors, amountCents, recordedAt };
}

export function ExpenseSheet({
	isOpen,
	expense,
	categorySuggestions,
	onClose,
	onSaved,
	onDeleted,
	getReturnFocusTarget,
}: ExpenseSheetProps) {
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
	const [startingValues] = useState(() => initialValues(expense));
	const [values, setValues] = useState(startingValues);
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
	const [status, setStatus] = useState<SheetStatus>("editing");
	const [serverError, setServerError] = useState("");
	const amountInputRef = useRef<HTMLInputElement>(null);
	const descriptionInputRef = useRef<HTMLInputElement>(null);
	const dateInputRef = useRef<HTMLButtonElement>(null);
	const titleRef = useRef<HTMLHeadingElement>(null);

	const hasRecordedAtChanged =
		values.recordedAt.dayKey !== startingValues.recordedAt.dayKey ||
		values.recordedAt.timeKey !== startingValues.recordedAt.timeKey;
	const hasChanges =
		values.amount !== startingValues.amount ||
		values.description !== startingValues.description ||
		values.category !== startingValues.category ||
		hasRecordedAtChanged;
	const isBusy = status === "saving";
	const previewCents = parseAmountToCents(values.amount);

	function updateField<Key extends keyof FormValues>(
		key: Key,
		value: FormValues[Key],
	) {
		setValues((current) => ({ ...current, [key]: value }));
		setFieldErrors((current) =>
			key in current ? { ...current, [key]: undefined } : current,
		);
	}

	// Leaving through a link or the back button asks in place, like closing.
	const navigationBlocker = useBlocker({
		shouldBlockFn: () => isOpen && (hasChanges || isBusy),
		enableBeforeUnload: isOpen && (hasChanges || isBusy),
		withResolver: true,
	});

	function handleOpenChange(nextIsOpen: boolean) {
		if (nextIsOpen || isBusy) return;
		if (hasChanges) setStatus("confirming-discard");
		else onClose();
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isBusy) return;
		const { errors, amountCents, recordedAt } = validate(values, {
			hasRecordedAtChanged,
		});
		setFieldErrors(errors);
		if (errors.amount) return amountInputRef.current?.focus();
		if (errors.description) return descriptionInputRef.current?.focus();
		if (errors.recordedAt) return dateInputRef.current?.focus();
		setStatus("saving");
		setServerError("");
		try {
			const input = {
				description: values.description,
				category: values.category,
				amountCents: amountCents as number,
				// Untouched, a new expense takes the server's "now" and an edited
				// one keeps its exact original time.
				...(hasRecordedAtChanged && recordedAt
					? { recordedAt: recordedAt.toISOString() }
					: {}),
			};
			const savedExpense = isNew
				? await createExpense.mutateAsync({ id: newExpenseId, ...input })
				: await updateExpense.mutateAsync({ id: expense.id, ...input });
			onSaved(savedExpense, isNew);
		} catch (error) {
			setServerError((error as Error).message);
			setStatus("editing");
		}
	}

	return (
		<Sheet open={isOpen} onOpenChange={handleOpenChange}>
			<SheetContent
				side={isWideScreen ? "right" : "bottom"}
				initialFocus={isNew ? amountInputRef : titleRef}
				finalFocus={getReturnFocusTarget}
				className="data-[side=bottom]:max-h-[92dvh] data-[side=bottom]:overflow-y-auto data-[side=right]:w-full data-[side=right]:overflow-y-auto data-[side=right]:sm:max-w-md"
			>
				<SheetHeader className="gap-2 p-5 pr-16 sm:p-6 sm:pr-16">
					<SheetTitle
						ref={titleRef}
						tabIndex={-1}
						className="text-base tracking-normal normal-case focus-visible:outline-none"
					>
						{isNew ? "Nova despesa" : "Editar despesa"}
					</SheetTitle>
					<SheetDescription className="text-pretty">
						{isNew ? (
							"Se o gasto foi em outro dia, ajuste a data."
						) : expense && isRecordedByBot(expense) ? (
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
					</SheetDescription>
				</SheetHeader>

				<form
					noValidate
					onSubmit={handleSubmit}
					className="flex flex-1 flex-col gap-6 px-5 pb-5 sm:px-6 sm:pb-6"
				>
					<FieldGroup>
						<Field data-invalid={Boolean(fieldErrors.amount) || undefined}>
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
								aria-invalid={Boolean(fieldErrors.amount) || undefined}
								aria-describedby="expense-amount-hint"
								className="font-heading text-lg tabular-nums"
								value={values.amount}
								onChange={(event) => updateField("amount", event.target.value)}
							/>
							{fieldErrors.amount ? (
								<FieldError id="expense-amount-hint">
									{fieldErrors.amount}
								</FieldError>
							) : (
								<FieldDescription
									id="expense-amount-hint"
									className="tabular-nums"
								>
									{previewCents
										? `Será salvo como ${formatCurrency(previewCents)}`
										: "Ex.: 12,50 ou 1.234,56"}
								</FieldDescription>
							)}
						</Field>
						<Field data-invalid={Boolean(fieldErrors.description) || undefined}>
							<FieldLabel htmlFor="expense-description">Descrição</FieldLabel>
							<Input
								ref={descriptionInputRef}
								id="expense-description"
								variant="comfortable"
								required
								maxLength={200}
								readOnly={isBusy}
								aria-invalid={Boolean(fieldErrors.description) || undefined}
								aria-describedby={
									fieldErrors.description
										? "expense-description-error"
										: undefined
								}
								value={values.description}
								onChange={(event) =>
									updateField("description", event.target.value)
								}
							/>
							<FieldError id="expense-description-error">
								{fieldErrors.description}
							</FieldError>
						</Field>
						<RecordedAtField
							value={values.recordedAt}
							onChange={(recordedAt) => updateField("recordedAt", recordedAt)}
							error={fieldErrors.recordedAt}
							readOnly={isBusy}
							dateInputRef={dateInputRef}
						/>
						<Field>
							<FieldLabel htmlFor="expense-category">Categoria</FieldLabel>
							<CategorySelect
								id="expense-category"
								allowNone
								value={values.category}
								onValueChange={(category) => updateField("category", category)}
								categories={categorySuggestions}
								disabled={isBusy}
								aria-describedby="expense-category-help"
							/>
							<FieldDescription id="expense-category-help">
								Opcional. Para uma que ainda não existe, escolha Nova categoria.
							</FieldDescription>
						</Field>
					</FieldGroup>

					<p
						id="expense-sheet-feedback"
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
					) : status === "confirming-discard" ? (
						<InlineConfirm
							question="Descartar as alterações desta despesa?"
							tone="destructive"
							confirmLabel="Descartar"
							cancelLabel="Voltar"
							onConfirm={onClose}
							onCancel={() => setStatus("editing")}
						/>
					) : (
						<div className="flex flex-col gap-3">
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
									// Deleting can be undone from the toast, so it asks nothing here.
									onClick={() => expense && onDeleted(expense)}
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
