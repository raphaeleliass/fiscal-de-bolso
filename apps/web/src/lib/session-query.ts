import { queryOptions } from "@tanstack/react-query";
import { authClient } from "./auth-client";

export const sessionQueryKey = ["session"] as const;

/**
 * The route guards read the session through this query instead of asking the
 * server on every navigation, which made each tab switch wait on a round
 * trip. Signing in, up or out drops it (see sign-in-form, sign-up-form and
 * user-menu); a session that expires sooner still gets a 401 from the API.
 */
export const sessionQueryOptions = queryOptions({
	queryKey: sessionQueryKey,
	queryFn: async () => (await authClient.getSession()).data ?? null,
	staleTime: 5 * 60_000,
});
