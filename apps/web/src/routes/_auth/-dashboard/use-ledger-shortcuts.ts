import { type RefObject, useEffect, useRef } from "react";

type LedgerShortcuts = {
	searchInputRef: RefObject<HTMLInputElement | null>;
	onMonthChange: (monthOffset: number) => void;
};

const isTypingTarget = (target: EventTarget | null) =>
	target instanceof HTMLElement &&
	Boolean(target.closest("input, textarea, select, [contenteditable='true']"));

// "/" jumps to search; ← and → change month. None of them fire while the
// person is typing or while a dialog (the expense sheet) is open.
export function useLedgerShortcuts({
	searchInputRef,
	onMonthChange,
}: LedgerShortcuts) {
	const onMonthChangeRef = useRef(onMonthChange);
	onMonthChangeRef.current = onMonthChange;

	useEffect(() => {
		function handleKeyDown(event: KeyboardEvent) {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			if (isTypingTarget(event.target)) return;
			if (document.querySelector("[role='dialog']")) return;
			if (event.key === "/" && searchInputRef.current) {
				event.preventDefault();
				searchInputRef.current.focus();
			} else if (event.key === "ArrowLeft") onMonthChangeRef.current(-1);
			else if (event.key === "ArrowRight") onMonthChangeRef.current(1);
		}
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [searchInputRef]);
}
