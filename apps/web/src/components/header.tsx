import { RiArrowRightUpLine } from "@remixicon/react";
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
			<div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 px-5 py-3 sm:px-8">
				<nav
					aria-label="Navegação principal"
					className="flex items-center gap-4"
				>
					<Link
						to="/"
						className="font-heading focus-visible:outline-ring inline-flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-base"
					>
						Fiscal de Bolso
					</Link>
					{!publicPage && pathname !== "/dashboard" && (
						<Link
							to="/dashboard"
							className="inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline"
						>
							Painel
						</Link>
					)}
				</nav>
				{landingPage && (
					<NavigationMenu
						className="order-last max-w-none min-w-0 basis-full justify-start sm:order-none sm:ml-auto sm:max-w-max sm:basis-auto"
						aria-label="Nesta página"
					>
						<NavigationMenuList className="flex-wrap">
							<NavigationMenuItem>
								<NavigationMenuLink href="#como-funciona">
									Como funciona
								</NavigationMenuLink>
							</NavigationMenuItem>
							<NavigationMenuItem>
								<NavigationMenuLink href="#duvidas">Dúvidas</NavigationMenuLink>
							</NavigationMenuItem>
							<NavigationMenuItem>
								<NavigationMenuLink render={<Link to="/login" />}>
									Acessar minha conta <RiArrowRightUpLine aria-hidden="true" />
								</NavigationMenuLink>
							</NavigationMenuItem>
						</NavigationMenuList>
					</NavigationMenu>
				)}
				<div className="flex shrink-0 items-center gap-2">
					<ModeToggle />
					{!publicPage && <UserMenu />}
				</div>
			</div>
		</header>
	);
}
