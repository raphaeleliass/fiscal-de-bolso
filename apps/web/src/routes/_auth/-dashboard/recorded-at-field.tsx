import {
	Field,
	FieldError,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiCalendarLine } from "@remixicon/react";
import { type Ref, useState } from "react";
import { ptBR } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { localDayKey, shiftDays } from "./expense";

export type RecordedAtValue = { dayKey: string; timeKey: string };

type RecordedAtFieldProps = {
	value: RecordedAtValue;
	onChange: (value: RecordedAtValue) => void;
	error?: string;
	readOnly?: boolean;
	dateInputRef?: Ref<HTMLButtonElement>;
};

const errorId = "expense-recorded-at-error";
const earliestDay = new Date(2000, 0, 1);
const dayLabelFormat = new Intl.DateTimeFormat("pt-BR", {
	day: "numeric",
	month: "short",
	year: "numeric",
});

/** "2026-12-09" as local midnight, the way the calendar counts days. */
function dayKeyToDate(dayKey: string) {
	const [year, month, day] = dayKey.split("-").map(Number);
	return new Date(year, month - 1, day);
}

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
	const [isCalendarOpen, setIsCalendarOpen] = useState(false);
	const isInvalid = Boolean(error);
	const selectedDay = value.dayKey ? dayKeyToDate(value.dayKey) : undefined;

	function handleDaySelect(day: Date | undefined) {
		if (!day) return;
		onChange({ ...value, dayKey: localDayKey(day) });
		setIsCalendarOpen(false);
	}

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
				{/* A calendar instead of the native date input: iOS sizes that input
				    on its own terms and it spilled over the time field. */}
				<Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
					<PopoverTrigger
						render={
							<Button
								ref={dateInputRef}
								id="expense-date"
								type="button"
								variant="outline"
								disabled={readOnly}
								aria-invalid={isInvalid || undefined}
								aria-describedby={isInvalid ? errorId : undefined}
								className="aria-invalid:border-destructive h-11 justify-between px-3 text-base font-normal tracking-normal normal-case tabular-nums"
							/>
						}
					>
						{selectedDay ? dayLabelFormat.format(selectedDay) : "Escolher dia"}
						<RiCalendarLine
							aria-hidden="true"
							className="text-muted-foreground size-4"
						/>
					</PopoverTrigger>
					<PopoverContent align="start" className="w-auto p-0">
						<Calendar
							mode="single"
							locale={ptBR}
							selected={selectedDay}
							defaultMonth={selectedDay}
							onSelect={handleDaySelect}
							disabled={[{ after: today }, { before: earliestDay }]}
							className="[--cell-size:--spacing(10)] sm:[--cell-size:--spacing(9)]"
						/>
					</PopoverContent>
				</Popover>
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
					// Without appearance-none, iOS gives the time input its own width
					// and it ignores the column. color-scheme themes the native picker.
					className={cn(
						"min-w-0 appearance-none tabular-nums [color-scheme:light] dark:[color-scheme:dark]",
						"[&::-webkit-date-and-time-value]:text-left",
					)}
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
