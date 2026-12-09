import { queryOptions, useQuery } from "@tanstack/react-query";
import type { CurrentAccount } from "./account";
import { api } from "./api";

export const accountQueryKey = ["account"] as const;

// Approval and the Telegram handshake happen elsewhere (an admin, the bot),
// so while one is under way the account is refetched whenever the person
// returns to the tab, instead of polling.
function isWaitingOnSomeone(account: CurrentAccount | undefined) {
	const telegramStatus = account?.telegram?.status;
	return (
		account?.access.status === "pending" ||
		telegramStatus === "pending" ||
		telegramStatus === "awaiting_confirmation" ||
		telegramStatus === "confirmed"
	);
}

export const accountQueryOptions = queryOptions({
	queryKey: accountQueryKey,
	queryFn: ({ signal }) => api<CurrentAccount>("/api/access/me", { signal }),
	staleTime: (query) => (isWaitingOnSomeone(query.state.data) ? 0 : 30_000),
});

export function useAccountQuery() {
	return useQuery(accountQueryOptions);
}
