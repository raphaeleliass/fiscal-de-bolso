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
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { sessionQueryOptions } from "@/lib/session-query";
import { clearStoredTelegramStartLink } from "@/routes/_auth/-dashboard/use-telegram-start-link";

export default function UserMenu() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { data: session, isPending } = useQuery({
		...sessionQueryOptions,
		refetchOnWindowFocus: "always",
	});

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
				render={
					<Button
						variant="outline"
						size="lg"
						className="max-sm:w-11 max-sm:px-0"
					/>
				}
			>
				<RiAccountCircleLine aria-hidden="true" className="sm:hidden" />
				{/* Phones show only the icon; wider screens name the account, and
				    that visible name is also what the button is called. */}
				<span className="sr-only sm:hidden">Minha conta</span>
				<span className="hidden max-w-40 truncate sm:inline">
					{session.user.name}
				</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				// Wide enough for the email instead of matching the trigger's width.
				className="bg-card w-auto max-w-[calc(100vw-2.5rem)] min-w-(--anchor-width)"
			>
				<DropdownMenuGroup>
					<DropdownMenuLabel className="flex flex-col gap-0.5">
						<span className="text-foreground font-medium">
							{session.user.name}
						</span>
						<span className="truncate">{session.user.email}</span>
					</DropdownMenuLabel>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						onClick={() => {
							authClient.signOut({
								fetchOptions: {
									onSuccess: () => {
										// Nothing of this account (session, expenses, admin
										// lists) may show to whoever signs in next.
										queryClient.clear();
										queryClient.setQueryData(
											sessionQueryOptions.queryKey,
											null,
										);
										clearStoredTelegramStartLink();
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
