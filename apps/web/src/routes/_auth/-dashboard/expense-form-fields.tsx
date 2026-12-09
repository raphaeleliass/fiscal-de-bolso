import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import type { RefObject } from "react";
import { Controller, type UseFormReturn, useWatch } from "react-hook-form";
import { CategorySelect } from "./category-select";
import { formatCurrency, parseAmountToCents } from "./expense";
import type {
	ExpenseFormOutput,
	ExpenseFormValues,
} from "./expense-form-schema";
import { RecordedAtField } from "./recorded-at-field";

type ExpenseFormFieldsProps = {
	form: UseFormReturn<ExpenseFormValues, unknown, ExpenseFormOutput>;
	/** Categories to offer, most relevant first. */
	categorySuggestions: string[];
	isBusy: boolean;
	/** The editor focuses the amount when it opens for a new expense. */
	amountInputRef: RefObject<HTMLInputElement | null>;
};

export function ExpenseFormFields({
	form,
	categorySuggestions,
	isBusy,
	amountInputRef,
}: ExpenseFormFieldsProps) {
	const {
		control,
		register,
		formState: { errors },
	} = form;
	const amount = useWatch({ control, name: "amount" });
	const previewCents = parseAmountToCents(amount);
	const { ref: registerAmountRef, ...amountField } = register("amount");

	return (
		<FieldGroup>
			<Field data-invalid={Boolean(errors.amount) || undefined}>
				<FieldLabel htmlFor="expense-amount">Valor (R$)</FieldLabel>
				<Input
					{...amountField}
					// react-hook-form focuses the field on an error; the editor
					// focuses it on open.
					ref={(element) => {
						registerAmountRef(element);
						amountInputRef.current = element;
					}}
					id="expense-amount"
					variant="comfortable"
					inputMode="decimal"
					autoComplete="off"
					maxLength={12}
					placeholder="0,00"
					readOnly={isBusy}
					aria-invalid={Boolean(errors.amount) || undefined}
					aria-describedby="expense-amount-hint"
					className="font-heading text-lg tabular-nums"
				/>
				{errors.amount ? (
					<FieldError id="expense-amount-hint">
						{errors.amount.message}
					</FieldError>
				) : (
					<FieldDescription id="expense-amount-hint" className="tabular-nums">
						{previewCents
							? `Será salvo como ${formatCurrency(previewCents)}`
							: "Ex.: 12,50 ou 1.234,56"}
					</FieldDescription>
				)}
			</Field>
			<Field data-invalid={Boolean(errors.description) || undefined}>
				<FieldLabel htmlFor="expense-description">Descrição</FieldLabel>
				<Input
					{...register("description")}
					id="expense-description"
					variant="comfortable"
					maxLength={200}
					readOnly={isBusy}
					aria-invalid={Boolean(errors.description) || undefined}
					aria-describedby={
						errors.description ? "expense-description-error" : undefined
					}
				/>
				<FieldError id="expense-description-error">
					{errors.description?.message}
				</FieldError>
			</Field>
			<Controller
				control={control}
				name="recordedAt"
				render={({ field, fieldState }) => (
					<RecordedAtField
						value={field.value}
						onChange={field.onChange}
						error={fieldState.error?.message}
						readOnly={isBusy}
						dateInputRef={field.ref}
					/>
				)}
			/>
			<Field data-invalid={Boolean(errors.category) || undefined}>
				<FieldLabel htmlFor="expense-category">Categoria</FieldLabel>
				<Controller
					control={control}
					name="category"
					render={({ field }) => (
						<CategorySelect
							id="expense-category"
							allowNone
							value={field.value}
							onValueChange={field.onChange}
							categories={categorySuggestions}
							disabled={isBusy}
							aria-describedby="expense-category-help"
						/>
					)}
				/>
				{errors.category ? (
					<FieldError id="expense-category-help">
						{errors.category.message}
					</FieldError>
				) : (
					<FieldDescription id="expense-category-help">
						Opcional. Para uma que ainda não existe, escolha Nova categoria.
					</FieldDescription>
				)}
			</Field>
		</FieldGroup>
	);
}
