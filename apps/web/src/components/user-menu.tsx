import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@fiscal-de-bolso/ui/components/dropdown-menu";
import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";
import { RiAccountCircleLine } from "@remixicon/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export default function UserMenu() {
	const navigate = useNavigate();
	const { data: session, isPending } = authClient.useSession();

	if (isPending) {
		return <Skeleton className="h-11 w-11 sm:w-24" />;
	}

	if (!session) {
		return (
			<Link
				to="/login"
				className={buttonVariants({ variant: "outline", size: "lg" })}
			>
				Entrar
			</Link>
		);
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label="Minha conta"
				render={
					<Button
						variant="outline"
						size="lg"
						className="max-sm:w-11 max-sm:px-0"
					/>
				}
			>
				<RiAccountCircleLine aria-hidden="true" className="sm:hidden" />
				<span className="hidden max-w-40 truncate sm:inline">
					{session.user.name}
				</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent className="bg-card">
				<DropdownMenuGroup>
					<DropdownMenuLabel>Minha conta</DropdownMenuLabel>
					<DropdownMenuSeparator />
					<DropdownMenuItem>{session.user.email}</DropdownMenuItem>
					<DropdownMenuItem
						variant="destructive"
						onClick={() => {
							authClient.signOut({
								fetchOptions: {
									onSuccess: () => {
										navigate({
											to: "/",
										});
									},
								},
							});
						}}
					>
						Sair
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
