import {
	createFileRoute,
	Outlet,
	redirect,
	useMatchRoute,
} from "@tanstack/react-router";
import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import { isApprovedAdmin } from "@/lib/account";
import { accountQueryOptions, useAccountQuery } from "@/lib/account-query";
import { DeferredDeleteProvider } from "./-dashboard/deferred-delete";
import { LedgerSkeleton } from "./-dashboard/ledger-skeleton";
import { TelegramSkeleton } from "./-dashboard/telegram-skeleton";
import { AreaNav, AreaNavSkeleton } from "./-shared/area-nav";

export const Route = createFileRoute("/_auth/dashboard")({
	component: DashboardLayout,
	// Older links pointed at /dashboard?area=admin before admin got its own route.
	beforeLoad: ({ search }) => {
		if ((search as Record<string, unknown>).area === "admin")
			throw redirect({ to: "/admin", replace: true });
	},
	// Starts the request on hover (the router preloads on intent) without
	// holding the navigation: the page shows its skeleton until it lands,
	// and from the cache on every visit after.
	loader: ({ context }) => {
		void context.queryClient.prefetchQuery(accountQueryOptions);
	},
});

function DashboardLayout() {
	// Refetched when the person returns to the tab while an approval is
	// pending; see accountQueryOptions.
	const account = useAccountQuery();
	const currentAccount = account.data;
	const telegramStatus = currentAccount?.telegram?.status;
	const matchRoute = useMatchRoute();
	const isFirstLoad = currentAccount === undefined && !account.error;

	return (
		<main
			id="conteudo"
			className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-5 sm:gap-8 sm:px-8 sm:py-8"
		>
			{isFirstLoad ? (
				<>
					<AreaNavSkeleton />
					{matchRoute({ to: "/dashboard/telegram" }) ? (
						<TelegramSkeleton />
					) : (
						<LedgerSkeleton />
					)}
				</>
			) : currentAccount?.access.status === "approved" ? (
				<DeferredDeleteProvider>
					<AreaNav
						isAdmin={isApprovedAdmin(currentAccount)}
						isTelegramConnected={telegramStatus === "approved"}
					/>
					<Outlet />
				</DeferredDeleteProvider>
			) : (
				<AccountGate account={account} />
			)}
		</main>
	);
}

function AccountGate({
	account,
}: {
	account: ReturnType<typeof useAccountQuery>;
}) {
	const accessStatus = account.data?.access.status;
	return (
		<section
			aria-labelledby="account-gate-title"
			className="flex flex-col gap-4"
		>
			<h1
				id="account-gate-title"
				className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
			>
				{accessStatus === "rejected" ? "Acesso recusado" : "Sua conta"}
			</h1>
			<LoadState query={account} skeletonRows={3} />
			{accessStatus === "pending" && (
				<div className="flex max-w-prose flex-col items-start gap-4">
					<p>
						Um administrador do Fiscal de Bolso precisa aprovar sua conta. Esta
						página se atualiza quando você voltar a ela; depois da aprovação,
						você poderá conectar o Telegram e ver suas despesas aqui.
					</p>
					<Button
						size="lg"
						variant="outline"
						disabled={account.isFetching}
						onClick={() => void account.refetch()}
					>
						{account.isFetching ? "Verificando…" : "Verificar aprovação"}
					</Button>
				</div>
			)}
			{accessStatus === "rejected" && (
				<p className="max-w-prose">
					Seu acesso foi recusado. Fale com quem convidou você para revisar a
					decisão.
				</p>
			)}
		</section>
	);
}
