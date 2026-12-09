import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiAddLine } from "@remixicon/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectSeparator,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { uncategorizedLabel } from "./month";

/** Where a category came from: picked in the list, or typed as a new one. */
export type CategoryOrigin = "list" | "typed";

type CategorySelectProps = {
	id: string;
	/** The category, or "" for none. */
	value: string;
	onValueChange: (category: string, origin: CategoryOrigin) => void;
	/** Most relevant first; the list shows them in this order. */
	categories: string[];
	/** Offers "Sem categoria" as the first option. */
	allowNone?: boolean;
	placeholder?: string;
	disabled?: boolean;
	/** "comfortable" in forms; "compact" inside the quick picker. */
	size?: "comfortable" | "compact";
	/** Tells the parent when the field switches to typing a new name. */
	onTypingChange?: (isTyping: boolean) => void;
	"aria-describedby"?: string;
};

// Option values that are not category names.
const noCategoryValue = "__sem-categoria__";
const newCategoryValue = "__nova-categoria__";

/**
 * Picks a category from the ones already in use, so the same category isn't
 * spelled three ways. "Nova categoria…" swaps the list for a text field.
 */
export function CategorySelect({
	id,
	value,
	onValueChange,
	categories,
	allowNone = false,
	placeholder = "Escolher categoria",
	disabled,
	size = "comfortable",
	onTypingChange,
	"aria-describedby": describedBy,
}: CategorySelectProps) {
	const [isTyping, setIsTyping] = useState(false);
	const [valueBeforeTyping, setValueBeforeTyping] = useState(value);
	const controlSizeClassName =
		size === "comfortable" ? "h-11 text-base" : "h-11 text-sm sm:h-9";

	function changeTyping(nextIsTyping: boolean) {
		setIsTyping(nextIsTyping);
		onTypingChange?.(nextIsTyping);
	}

	function handleSelect(selectedValue: string | null) {
		if (selectedValue === newCategoryValue) {
			setValueBeforeTyping(value);
			changeTyping(true);
			onValueChange("", "typed");
			return;
		}
		onValueChange(
			selectedValue === noCategoryValue || selectedValue === null
				? ""
				: selectedValue,
			"list",
		);
	}

	function handleBackToList() {
		changeTyping(false);
		onValueChange(valueBeforeTyping, "list");
	}

	if (isTyping)
		return (
			<div className="flex flex-col items-start gap-1">
				<Input
					id={id}
					// The person just asked to type, so the field takes focus.
					autoFocus
					autoComplete="off"
					maxLength={60}
					placeholder="Nome da nova categoria"
					disabled={disabled}
					aria-describedby={describedBy}
					className={controlSizeClassName}
					value={value}
					onChange={(event) => onValueChange(event.target.value, "typed")}
				/>
				<Button
					type="button"
					variant="link"
					size="sm"
					disabled={disabled}
					className="text-muted-foreground hover:text-foreground h-auto min-h-11 px-0 text-xs tracking-normal normal-case sm:min-h-9"
					onClick={handleBackToList}
				>
					Escolher da lista
				</Button>
			</div>
		);

	const items = [
		...(allowNone
			? [{ value: noCategoryValue, label: uncategorizedLabel }]
			: []),
		...categories.map((category) => ({ value: category, label: category })),
		{ value: newCategoryValue, label: "Nova categoria…" },
	];
	const selectedValue = value ? value : allowNone ? noCategoryValue : null;

	return (
		<Select
			items={items}
			value={selectedValue}
			onValueChange={handleSelect}
			disabled={disabled}
		>
			<SelectTrigger
				id={id}
				aria-describedby={describedBy}
				// Bordered like the other inputs in the form.
				className={cn(
					"border-input dark:bg-input/30 focus-visible:border-ring w-full border px-3",
					controlSizeClassName,
				)}
			>
				<SelectValue placeholder={placeholder} />
			</SelectTrigger>
			<SelectContent alignItemWithTrigger={false}>
				{allowNone && (
					<SelectItem
						value={noCategoryValue}
						className="min-h-11 italic sm:min-h-9"
					>
						{uncategorizedLabel}
					</SelectItem>
				)}
				{categories.map((category) => (
					<SelectItem
						key={category}
						value={category}
						className="min-h-11 sm:min-h-9"
					>
						{category}
					</SelectItem>
				))}
				<SelectSeparator />
				<SelectItem value={newCategoryValue} className="min-h-11 sm:min-h-9">
					<RiAddLine aria-hidden="true" />
					Nova categoria…
				</SelectItem>
			</SelectContent>
		</Select>
	);
}
