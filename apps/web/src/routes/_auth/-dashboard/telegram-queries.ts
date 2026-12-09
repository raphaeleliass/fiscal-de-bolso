import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CurrentAccount, TelegramLink } from "@/lib/account";
import { accountQueryKey } from "@/lib/account-query";
import { api } from "@/lib/api";

// Every step of the handshake changes the account's Telegram status, so each
// one ends by refetching the account, whether it worked or not.
function useAccountRefresh() {
	const queryClient = useQueryClient();
	return {
		queryClient,
		refreshAccount: () =>
			queryClient.invalidateQueries({ queryKey: accountQueryKey }),
	};
}

export function useCreateTelegramLink() {
	const { refreshAccount } = useAccountRefresh();
	return useMutation({
		mutationFn: () =>
			api<{ url: string }>("/api/telegram/link", { method: "POST" }),
		onSettled: refreshAccount,
	});
}

export function useConfirmTelegramLink() {
	const { queryClient, refreshAccount } = useAccountRefresh();
	return useMutation({
		mutationFn: (link: TelegramLink) =>
			api(`/api/telegram/link/${link.id}/confirm`, { method: "POST" }),
		// Shown at once; the refetch then brings the server's own view.
		onSuccess: (_, link) =>
			queryClient.setQueryData<CurrentAccount>(accountQueryKey, (account) =>
				account
					? { ...account, telegram: { ...link, status: "confirmed" } }
					: account,
			),
		onSettled: refreshAccount,
	});
}

export function useUnlinkTelegram() {
	const { queryClient, refreshAccount } = useAccountRefresh();
	return useMutation({
		mutationFn: () => api("/api/telegram/link", { method: "DELETE" }),
		onSuccess: () =>
			queryClient.setQueryData<CurrentAccount>(accountQueryKey, (account) =>
				account ? { ...account, telegram: null } : account,
			),
		onSettled: refreshAccount,
	});
}
