import { useRef, useState } from "react";

// Runs one mutation at a time and keeps a per-key status message, so each
// row or form can show the outcome of its own action next to it.
export function useAction() {
	const isRunning = useRef(false);
	const [busyKey, setBusyKey] = useState("");
	const [notice, setNotice] = useState<{ key: string; text: string }>();

	async function run<T>(
		key: string,
		action: () => Promise<T>,
		successMessage: string,
		commit?: (data: T) => void,
	) {
		if (isRunning.current) return;
		isRunning.current = true;
		setBusyKey(key);
		setNotice(undefined);
		try {
			const data = await action();
			commit?.(data);
			setNotice({ key, text: successMessage });
		} catch (error) {
			setNotice({ key, text: (error as Error).message });
		} finally {
			isRunning.current = false;
			setBusyKey("");
		}
	}

	function feedback(key: string) {
		const message =
			busyKey === key ? "Processando…" : notice?.key === key ? notice.text : "";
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

	return { busy: busyKey, run, feedback };
}
