import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			// Expenses change when the person acts here or messages the bot;
			// half a minute keeps tab switches from refetching on every move.
			staleTime: 30_000,
			// One retry covers a dropped request; more would only delay the
			// error the person can act on.
			retry: 1,
		},
	},
});
