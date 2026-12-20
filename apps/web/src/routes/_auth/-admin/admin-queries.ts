import {
	queryOptions,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import type { TelegramLink } from "@/lib/account";
import { api, apiList } from "@/lib/api";
import type { Member, WaitlistEntry } from "./admin-types";

export const adminQueryKeys = {
	members: ["admin", "members"],
	telegramLinks: ["admin", "telegram-links"],
	waitlist: ["admin", "waitlist"],
} as const;

export const membersQueryOptions = queryOptions({
	queryKey: adminQueryKeys.members,
	queryFn: ({ signal }) => apiList<Member>("/api/admin/users", signal),
});

export const telegramLinksQueryOptions = queryOptions({
	queryKey: adminQueryKeys.telegramLinks,
	queryFn: ({ signal }) =>
		apiList<TelegramLink>("/api/admin/telegram-links", signal),
});

export const waitlistQueryOptions = queryOptions({
	queryKey: adminQueryKeys.waitlist,
	queryFn: ({ signal }) =>
		apiList<WaitlistEntry>("/api/admin/waitlist", signal),
});

export type Decision = "approved" | "rejected";

export function useDecideMember() {
	const queryClient = useQueryClient();
	return useMutation({
		// expectedStatus lets the server refuse a decision made on a stale list.
		mutationFn: ({ member, status }: { member: Member; status: Decision }) =>
			api(`/api/admin/users/${member.id}/status`, {
				method: "POST",
				body: JSON.stringify({ status, expectedStatus: member.status }),
			}),
		onSuccess: (_, { member, status }) => {
			queryClient.setQueryData<Member[]>(adminQueryKeys.members, (members) =>
				members?.map((item) =>
					item.id === member.id ? { ...item, status } : item,
				),
			);
			// Revoking access also removes the person's Telegram link.
			if (status === "rejected")
				void queryClient.invalidateQueries({
					queryKey: adminQueryKeys.telegramLinks,
				});
		},
		// Someone else may have decided first; show the list as it is now.
		onError: () =>
			queryClient.invalidateQueries({ queryKey: adminQueryKeys.members }),
	});
}

export function useDecideTelegramLink() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ link, status }: { link: TelegramLink; status: Decision }) =>
			api(`/api/admin/telegram-links/${link.id}/status`, {
				method: "POST",
				body: JSON.stringify({ status }),
			}),
		onSuccess: (_, { link, status }) =>
			queryClient.setQueryData<TelegramLink[]>(
				adminQueryKeys.telegramLinks,
				(links) =>
					links?.map((item) =>
						item.id === link.id ? { ...item, status } : item,
					),
			),
		onError: () =>
			queryClient.invalidateQueries({
				queryKey: adminQueryKeys.telegramLinks,
			}),
	});
}

export function useSendInvite() {
	return useMutation({
		mutationFn: (email: string) =>
			api("/api/admin/invitations", {
				method: "POST",
				body: JSON.stringify({ email }),
			}),
	});
}
