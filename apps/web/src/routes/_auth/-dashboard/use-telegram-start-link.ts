import { useCallback, useState } from "react";

const storageKey = "fiscal-de-bolso:telegram-start-link";
// Matches the server's link lifetime; the server's expiresAt still decides.
const linkLifetimeMs = 15 * 60 * 1000;

type StoredStartLink = { url: string; expiresAt: number; userId: string };

export function clearStoredTelegramStartLink() {
	try {
		sessionStorage.removeItem(storageKey);
	} catch {
		// A browser that blocks storage still supports signing out.
	}
}

function readStoredLink(): StoredStartLink | null {
	try {
		const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
		return typeof stored?.url === "string" &&
			/^https:\/\/t\.me\/[a-z0-9_]+\?start=[a-f0-9]{64}$/i.test(stored.url) &&
			typeof stored?.userId === "string" &&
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
export function useTelegramStartLink(userId: string | undefined) {
	const [storedLink, setStoredLink] = useState(readStoredLink);

	function saveStartLink(url: string) {
		if (!userId) return;
		const nextLink = { url, expiresAt: Date.now() + linkLifetimeMs, userId };
		sessionStorage.setItem(storageKey, JSON.stringify(nextLink));
		setStoredLink(nextLink);
	}

	// Stable, because callers clear the link from an effect.
	const clearStartLink = useCallback(() => {
		clearStoredTelegramStartLink();
		setStoredLink(null);
	}, []);

	return {
		startLink:
			storedLink &&
			storedLink.userId === userId &&
			storedLink.expiresAt > Date.now()
				? storedLink.url
				: undefined,
		saveStartLink,
		clearStartLink,
	};
}
