import { useState } from "react";

/**
 * The outcome of the last action, shown next to the row or form it belongs
 * to. Mutations report here from their onSuccess and onError callbacks.
 */
export function useStatusNotice() {
	const [notice, setNotice] = useState<{ key: string; text: string }>();

	function show(key: string, text: string) {
		setNotice({ key, text });
	}

	function clear() {
		setNotice(undefined);
	}

	// Always rendered, so screen readers announce the message when it appears.
	function feedback(key: string, isBusy = false) {
		const message = isBusy
			? "Processando…"
			: notice?.key === key
				? notice.text
				: "";
		return (
			<p
				className={
					message ? "text-muted-foreground text-sm wrap-anywhere" : "sr-only"
				}
				role="status"
			>
				{message}
			</p>
		);
	}

	return { show, clear, feedback };
}

export type StatusNotice = ReturnType<typeof useStatusNotice>;
