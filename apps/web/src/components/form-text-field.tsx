import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiEyeLine, RiEyeOffLine } from "@remixicon/react";
import { type ComponentProps, type ReactNode, useState } from "react";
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
	type,
	...inputProps
}: FormTextFieldProps<Values>) {
	const isPassword = type === "password";
	const [isPasswordVisible, setIsPasswordVisible] = useState(false);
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
			<div className="relative">
				<Input
					variant="comfortable"
					{...inputProps}
					{...register(name)}
					type={isPassword && isPasswordVisible ? "text" : type}
					id={id}
					aria-invalid={Boolean(error) || undefined}
					aria-describedby={hasHint ? hintId : undefined}
					className={isPassword ? "pr-11" : undefined}
				/>
				{isPassword && (
					// Typing blind on a phone, or where a password manager can't
					// fill in (Telegram's in-app browser), is where typos happen.
					<button
						type="button"
						aria-label="Mostrar senha"
						aria-pressed={isPasswordVisible}
						aria-controls={id}
						onClick={() => setIsPasswordVisible((isVisible) => !isVisible)}
						className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center"
					>
						{isPasswordVisible ? (
							<RiEyeOffLine aria-hidden="true" className="size-4" />
						) : (
							<RiEyeLine aria-hidden="true" className="size-4" />
						)}
					</button>
				)}
			</div>
			{error ? (
				<FieldError id={hintId}>{error.message}</FieldError>
			) : description ? (
				<FieldDescription id={hintId}>{description}</FieldDescription>
			) : null}
		</Field>
	);
}
