import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { LoadState } from "@/components/load-state";
import { Button } from "@/components/ui/button";
import { type CurrentAccount, isApprovedAdmin } from "@/lib/account";
import { useResource } from "@/lib/api";
import { AccountProvider } from "./-dashboard/account-context";
import { DeferredDeleteProvider } from "./-dashboard/deferred-delete";
import { AreaNav } from "./-shared/area-nav";

export const Route = createFileRoute("/_auth/dashboard")({
	component: DashboardLayout,
	// Older links pointed at /dashboard?area=admin before admin got its own route.
	beforeLoad: ({ search }) => {
		if ((search as Record<string, unknown>).area === "admin")
			throw redirect({ to: "/admin", replace: true });
	},
});

function DashboardLayout() {
	const account = useResource<CurrentAccount>("/api/access/me");
	const currentAccount = account.data;
	const telegramStatus = currentAccount?.telegram?.status;
	const isWaitingOnSomeone =
		currentAccount?.access.status === "pending" ||
		telegramStatus === "pending" ||
		telegramStatus === "awaiting_confirmation" ||
		telegramStatus === "confirmed";
	const reloadAccount = account.reload;

	// Approvals and the Telegram handshake happen elsewhere; refresh when the
	// person comes back to this tab instead of polling.
	useEffect(() => {
		if (!isWaitingOnSomeone) return;
		const handleReturn = () => {
			if (document.visibilityState === "visible") void reloadAccount();
		};
		document.addEventListener("visibilitychange", handleReturn);
		window.addEventListener("focus", handleReturn);
		return () => {
			document.removeEventListener("visibilitychange", handleReturn);
			window.removeEventListener("focus", handleReturn);
		};
	}, [isWaitingOnSomeone, reloadAccount]);

	return (
		<main
			id="conteudo"
			className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-5 sm:gap-8 sm:px-8 sm:py-8"
		>
			{currentAccount?.access.status === "approved" ? (
				<AccountProvider value={account}>
					<DeferredDeleteProvider>
						<AreaNav
							isAdmin={isApprovedAdmin(currentAccount)}
							isTelegramConnected={telegramStatus === "approved"}
						/>
						<Outlet />
					</DeferredDeleteProvider>
				</AccountProvider>
			) : (
				<AccountGate account={account} />
			)}
		</main>
	);
}

function AccountGate({
	account,
}: {
	account: ReturnType<typeof useResource<CurrentAccount>>;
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
			<LoadState resource={account} skeletonRows={3} />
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
						disabled={account.loading}
						onClick={() => void account.reload()}
					>
						{account.loading ? "Verificando…" : "Verificar aprovação"}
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
