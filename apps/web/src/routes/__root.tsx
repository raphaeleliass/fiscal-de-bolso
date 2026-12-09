import { Toaster } from "@fiscal-de-bolso/ui/components/sonner";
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

export type RouterAppContext = Record<string, never>;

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
					"Fiscal de Bolso está sendo construído para registrar despesas pelo Telegram e revisar seus lançamentos na web. Entre na lista de espera.",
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
				<Toaster richColors />
			</ThemeProvider>
			{import.meta.env.DEV && pathname !== "/" && (
				<TanStackRouterDevtools position="bottom-right" />
			)}
		</>
	);
}
