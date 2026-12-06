import { createContext, useContext } from "react";
import type { CurrentAccount } from "@/lib/account";
import type { Resource } from "@/lib/api";

const AccountContext = createContext<Resource<CurrentAccount> | null>(null);

export const AccountProvider = AccountContext.Provider;

export function useAccount() {
	const account = useContext(AccountContext);
	if (!account) throw new Error("useAccount must be used inside the dashboard");
	return account;
}
