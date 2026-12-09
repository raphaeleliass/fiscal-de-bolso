import { Toaster } from "@fiscal-de-bolso/ui/components/sonner";
import {
	RiCheckLine,
	RiErrorWarningLine,
	RiInformationLine,
	RiLoader4Line,
} from "@remixicon/react";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Outlet,
	useLocation,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

import Header from "@/components/header";
import { SkipLink } from "@/components/skip-link";
import SmoothScrollProvider from "@/components/smooth-scroll-provider";
import { ThemeProvider } from "@/components/theme-provider";

import "../index.css";
import { useIsBottomEdgeCovered } from "@/lib/toast-placement";

export type RouterAppContext = { queryClient: QueryClient };

export const Route = createRootRouteWithContext<RouterAppContext>()({
	component: RootComponent,
	head: () => ({
		meta: [
			{
				title: "Fiscal de Bolso — despesas na conversa, organizadas na web",
			},
			{
				name: "description",
				content:
					"Mande o gasto por áudio ou mensagem ao bot do Telegram; nada é salvo antes do seu OK. Confira tudo na web. Acesso por convite: entre na lista de espera.",
			},
		],
		links: [
			{
				rel: "icon",
				href: "/favicon.ico",
			},
		],
	}),
});

function RootComponent() {
	const isBottomEdgeCovered = useIsBottomEdgeCovered();
	const { pathname } = useLocation();
	return (
		<>
			<HeadContent />
			<ThemeProvider
				attribute="class"
				defaultTheme="dark"
				enableSystem={false}
				disableTransitionOnChange
				storageKey="vite-ui-theme"
				// The no-flash theme script lives in index.html, the only place a
				// client-rendered app can run one before first paint. Marking the
				// provider's own copy as data keeps React from warning about it.
				scriptProps={{ type: "application/json" }}
			>
				<SkipLink />
				<SmoothScrollProvider enabled={pathname === "/"}>
					<div
						data-landing={pathname === "/" ? "" : undefined}
						className="grid h-svh grid-rows-[auto_1fr] data-[landing]:h-auto data-[landing]:min-h-svh"
					>
						<Header />
						<Outlet />
					</div>
				</SmoothScrollProvider>
				<Toaster
					// The app's own icon set, so toasts match the rest of the interface.
					icons={{
						success: <RiCheckLine className="size-4" />,
						info: <RiInformationLine className="size-4" />,
						warning: <RiErrorWarningLine className="size-4" />,
						error: <RiErrorWarningLine className="size-4" />,
						loading: <RiLoader4Line className="size-4 animate-spin" />,
					}}
					position={isBottomEdgeCovered ? "top-center" : "bottom-right"}
					// On phones the ledger docks "Nova despesa" to the bottom edge; toasts
					// sit above it so an undo never hides the button.
					mobileOffset={{ bottom: "calc(env(safe-area-inset-bottom) + 80px)" }}
				/>
			</ThemeProvider>
			{import.meta.env.DEV && pathname !== "/" && (
				<TanStackRouterDevtools position="bottom-right" />
			)}
		</>
	);
}
