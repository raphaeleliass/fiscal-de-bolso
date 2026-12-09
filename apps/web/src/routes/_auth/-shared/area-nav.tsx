import { RiCheckLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";

type AreaNavProps = { isAdmin: boolean; isTelegramConnected?: boolean };

const areaLinkClassName =
	"text-muted-foreground aria-[current=page]:text-foreground inline-flex min-h-11 items-center border-b-2 border-transparent text-sm aria-[current=page]:border-foreground hover:text-foreground";

export function AreaNav({ isAdmin, isTelegramConnected }: AreaNavProps) {
	return (
		<nav
			aria-label="Áreas do painel"
			className="border-border flex flex-wrap gap-x-6 border-b"
		>
			<Link
				to="/dashboard"
				activeOptions={{ exact: true }}
				className={areaLinkClassName}
			>
				Despesas
			</Link>
			<Link to="/dashboard/telegram" className={`${areaLinkClassName} gap-1.5`}>
				Telegram
				{isTelegramConnected && (
					<>
						<RiCheckLine aria-hidden="true" className="size-4" />
						<span className="sr-only">(conectado)</span>
					</>
				)}
			</Link>
			{isAdmin && (
				<Link to="/admin" className={areaLinkClassName}>
					Administração
				</Link>
			)}
		</nav>
	);
}
