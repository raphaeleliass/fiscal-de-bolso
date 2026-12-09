import {
	Field,
	FieldError,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import { localDayKey, shiftDays } from "./expense";

export type RecordedAtValue = { dayKey: string; timeKey: string };

type RecordedAtFieldProps = {
	value: RecordedAtValue;
	onChange: (value: RecordedAtValue) => void;
	error?: string;
	readOnly?: boolean;
	dateInputRef?: Ref<HTMLInputElement>;
};

const errorId = "expense-recorded-at-error";

// Late entries are usually from today or yesterday, so those are one tap away;
// anything older goes through the date input.
export function RecordedAtField({
	value,
	onChange,
	error,
	readOnly,
	dateInputRef,
}: RecordedAtFieldProps) {
	const today = new Date();
	const todayKey = localDayKey(today);
	const quickDays = [
		{ label: "Hoje", dayKey: todayKey },
		{ label: "Ontem", dayKey: localDayKey(shiftDays(today, -1)) },
	];
	const isInvalid = Boolean(error);
	// Native date and time pickers follow the page theme only with color-scheme.
	const nativePickerTheme = "[color-scheme:light] dark:[color-scheme:dark]";

	return (
		<Field data-invalid={isInvalid || undefined}>
			<FieldLabel htmlFor="expense-date">Data</FieldLabel>
			<div className="grid grid-cols-2 gap-2">
				{quickDays.map((quickDay) => {
					const isSelected = value.dayKey === quickDay.dayKey;
					return (
						<Button
							key={quickDay.label}
							type="button"
							size="lg"
							variant={isSelected ? "secondary" : "outline"}
							aria-pressed={isSelected}
							disabled={readOnly}
							// The field turns red when invalid; the shortcuts are not the error.
							className="text-foreground aria-pressed:border-foreground"
							onClick={() => onChange({ ...value, dayKey: quickDay.dayKey })}
						>
							{quickDay.label}
						</Button>
					);
				})}
			</div>
			<div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
				<Input
					ref={dateInputRef}
					id="expense-date"
					type="date"
					variant="comfortable"
					required
					max={todayKey}
					min="2000-01-01"
					readOnly={readOnly}
					aria-invalid={isInvalid || undefined}
					aria-describedby={isInvalid ? errorId : undefined}
					className={`tabular-nums ${nativePickerTheme}`}
					value={value.dayKey}
					onChange={(event) =>
						onChange({ ...value, dayKey: event.target.value })
					}
				/>
				<label htmlFor="expense-time" className="sr-only">
					Horário
				</label>
				<Input
					id="expense-time"
					type="time"
					variant="comfortable"
					required
					readOnly={readOnly}
					aria-invalid={isInvalid || undefined}
					aria-describedby={isInvalid ? errorId : undefined}
					className={`tabular-nums ${nativePickerTheme}`}
					value={value.timeKey}
					onChange={(event) =>
						onChange({ ...value, timeKey: event.target.value })
					}
				/>
			</div>
			<FieldError id={errorId}>{error}</FieldError>
		</Field>
	);
}
