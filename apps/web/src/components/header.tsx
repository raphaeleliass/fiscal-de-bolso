import { Link, useLocation } from "@tanstack/react-router";

import { ModeToggle } from "./mode-toggle";
import {
	NavigationMenu,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
} from "./ui/navigation-menu";
import UserMenu from "./user-menu";

export default function Header() {
	const pathname = useLocation().pathname;
	const landingPage = pathname === "/";
	// These pages carry their own area nav, which already links back to the ledger.
	const hasAreaNav =
		pathname.startsWith("/dashboard") || pathname.startsWith("/admin");
	const authPage = ["/login", "/forgot-password", "/reset-password"].includes(
		pathname,
	);

	const publicPage =
		landingPage ||
		authPage ||
		pathname === "/privacidade" ||
		pathname === "/lista-de-espera/remover";

	return (
		<header
			id={landingPage ? "inicio" : undefined}
			className="border-border border-b"
		>
			<div
				className={`mx-auto flex w-full items-center justify-between gap-x-4 px-5 py-3 sm:px-8 ${
					// Signed-in areas use a narrower column; the header lines up with it.
					hasAreaNav ? "max-w-5xl" : "max-w-6xl"
				}`}
			>
				<nav
					aria-label="Navegação principal"
					className="flex items-center gap-4"
				>
					<Link
						// Signed in, the brand leads home to the ledger, not the landing page.
						to={publicPage ? "/" : "/dashboard"}
						className="focus-visible:outline-ring inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-4"
					>
						{/* One wordmark per theme; the hidden one is out of the accessibility tree. */}
						<img
							src="/logo-nome-preto.svg"
							alt="Fiscal de Bolso"
							width={154}
							height={28}
							className="h-6 w-auto sm:h-7 dark:hidden"
						/>
						<img
							src="/logo-nome-branco.svg"
							alt="Fiscal de Bolso"
							width={154}
							height={28}
							className="hidden h-6 w-auto sm:h-7 dark:block"
						/>
					</Link>
					{!publicPage && !hasAreaNav && (
						<Link
							to="/dashboard"
							className="inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
						>
							Painel
						</Link>
					)}
				</nav>
				{landingPage && (
					// The page is short and the hero already leads to the waitlist, so
					// the section anchors only earn their space on wider screens.
					<NavigationMenu
						className="ml-auto hidden sm:flex"
						aria-label="Nesta página"
					>
						<NavigationMenuList>
							<NavigationMenuItem>
								<NavigationMenuLink href="#como-funciona">
									Como funciona
								</NavigationMenuLink>
							</NavigationMenuItem>
							<NavigationMenuItem>
								<NavigationMenuLink href="#duvidas">Dúvidas</NavigationMenuLink>
							</NavigationMenuItem>
						</NavigationMenuList>
					</NavigationMenu>
				)}
				<div className="flex shrink-0 items-center gap-2">
					{landingPage && (
						// Access is invite-only, so signing in is for the few who already
						// have an account; it stays quiet next to the waitlist call to action.
						<p className="text-muted-foreground mr-2 text-sm">
							<span className="hidden md:inline">Já tem convite? </span>
							<Link
								to="/login"
								className="text-foreground inline-flex min-h-11 items-center underline underline-offset-4"
							>
								<span className="md:hidden">Minha conta</span>
								<span className="hidden md:inline">Entrar</span>
							</Link>
						</p>
					)}
					<ModeToggle />
					{!publicPage && <UserMenu />}
				</div>
			</div>
		</header>
	);
}
