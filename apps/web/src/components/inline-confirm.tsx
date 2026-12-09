import { type ReactNode, useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type InlineConfirmProps = {
	question: ReactNode;
	confirmLabel: string;
	cancelLabel: string;
	/** Shown on the confirm button while the action runs. */
	busyLabel?: string;
	isBusy?: boolean;
	tone?: "destructive" | "default";
	onConfirm: () => void;
	onCancel: () => void;
	className?: string;
};

/**
 * Asks before a consequential action in place, next to the control that
 * triggered it, instead of a browser dialog. The question takes focus so
 * screen readers announce it and keyboard users land on the choice.
 */
export function InlineConfirm({
	question,
	confirmLabel,
	cancelLabel,
	busyLabel,
	isBusy = false,
	tone = "default",
	onConfirm,
	onCancel,
	className,
}: InlineConfirmProps) {
	const questionId = useId();
	const questionRef = useRef<HTMLParagraphElement>(null);

	useEffect(() => {
		questionRef.current?.focus();
	}, []);

	return (
		<fieldset
			aria-labelledby={questionId}
			className={cn(
				"flex flex-col gap-3 border p-4",
				tone === "destructive" ? "border-destructive/40" : "border-border",
				className,
			)}
		>
			<p
				ref={questionRef}
				id={questionId}
				tabIndex={-1}
				className="text-sm focus-visible:outline-none"
			>
				{question}
			</p>
			<div className="grid grid-cols-2 gap-3">
				<Button
					type="button"
					size="lg"
					variant={tone === "destructive" ? "destructive" : "default"}
					disabled={isBusy}
					onClick={onConfirm}
				>
					{isBusy && busyLabel ? busyLabel : confirmLabel}
				</Button>
				<Button
					type="button"
					size="lg"
					variant="outline"
					disabled={isBusy}
					onClick={onCancel}
				>
					{cancelLabel}
				</Button>
			</div>
		</fieldset>
	);
}
