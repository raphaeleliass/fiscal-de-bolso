import { useCallback, useState } from "react";

const storageKey = "fiscal-de-bolso:telegram-start-link";
// Matches the server's link lifetime; the server's expiresAt still decides.
const linkLifetimeMs = 15 * 60 * 1000;

type StoredStartLink = { url: string; expiresAt: number };

function readStoredLink(): StoredStartLink | null {
	try {
		const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
		return typeof stored?.url === "string" &&
			typeof stored?.expiresAt === "number" &&
			stored.expiresAt > Date.now()
			? stored
			: null;
	} catch {
		return null;
	}
}

/**
 * The server keeps only a hash of the start token, so it can't hand the link
 * back. Keeping it in this tab's sessionStorage lets "Abrir Telegram" survive
 * a reload or a phone browser discarding the tab while the person is in
 * Telegram, without the link outliving the tab or its 15 minutes.
 */
export function useTelegramStartLink() {
	const [storedLink, setStoredLink] = useState(readStoredLink);

	function saveStartLink(url: string) {
		const nextLink = { url, expiresAt: Date.now() + linkLifetimeMs };
		sessionStorage.setItem(storageKey, JSON.stringify(nextLink));
		setStoredLink(nextLink);
	}

	// Stable, because callers clear the link from an effect.
	const clearStartLink = useCallback(() => {
		sessionStorage.removeItem(storageKey);
		setStoredLink(null);
	}, []);

	return {
		startLink:
			storedLink && storedLink.expiresAt > Date.now()
				? storedLink.url
				: undefined,
		saveStartLink,
		clearStartLink,
	};
}
