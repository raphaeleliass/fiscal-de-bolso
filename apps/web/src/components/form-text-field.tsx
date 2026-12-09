import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import type { ComponentProps, ReactNode } from "react";
import { type FieldValues, type Path, useFormContext } from "react-hook-form";

type FormTextFieldProps<Values extends FieldValues> = {
	name: Path<Values>;
	id: string;
	label: ReactNode;
	/** Shown next to the label, such as "Esqueci minha senha". */
	labelAside?: ReactNode;
	/** Help under the field; an error takes its place. */
	description?: ReactNode;
} & Omit<ComponentProps<typeof Input>, "name" | "id" | "form">;

/**
 * A labelled text input wired to the surrounding react-hook-form form
 * (through FormProvider). The Zod error replaces the help text and is tied
 * to the input, so screen readers read it with the field.
 */
export function FormTextField<Values extends FieldValues>({
	name,
	id,
	label,
	labelAside,
	description,
	...inputProps
}: FormTextFieldProps<Values>) {
	const { register, getFieldState, formState } = useFormContext<Values>();
	const { error } = getFieldState(name, formState);
	const hintId = `${id}-hint`;
	const hasHint = Boolean(error || description);

	return (
		<Field data-invalid={Boolean(error) || undefined}>
			{labelAside ? (
				<div className="flex items-center justify-between gap-3">
					<FieldLabel htmlFor={id}>{label}</FieldLabel>
					{labelAside}
				</div>
			) : (
				<FieldLabel htmlFor={id}>{label}</FieldLabel>
			)}
			<Input
				variant="comfortable"
				{...inputProps}
				{...register(name)}
				id={id}
				aria-invalid={Boolean(error) || undefined}
				aria-describedby={hasHint ? hintId : undefined}
			/>
			{error ? (
				<FieldError id={hintId}>{error.message}</FieldError>
			) : description ? (
				<FieldDescription id={hintId}>{description}</FieldDescription>
			) : null}
		</Field>
	);
}
