import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@fiscal-de-bolso/ui/components/card";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { Label } from "@fiscal-de-bolso/ui/components/label";
import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { Button } from "@/components/ui/button";

import { authClient } from "@/lib/auth-client";
import Loader from "./loader";

export default function SignInForm({
	hasInvite,
	onSwitchToSignUp,
}: {
	hasInvite: boolean;
	onSwitchToSignUp: () => void;
}) {
	const [error, setError] = useState("");
	const navigate = useNavigate({ from: "/" });
	const { isPending } = authClient.useSession();
	const form = useForm({
		defaultValues: { email: "", password: "" },
		onSubmit: async ({ value }) => {
			setError("");
			await authClient.signIn.email(value, {
				onSuccess: () => {
					navigate({ to: "/dashboard" });
					toast.success("Login realizado");
				},
				onError: () => {
					setError(
						"Não foi possível entrar. Confira seu e-mail e sua senha e tente novamente. Se precisar de ajuda, responda à mensagem em que recebeu seu convite.",
					);
				},
			});
		},
		validators: {
			onSubmit: z.object({
				email: z.email("Informe um e-mail válido."),
				password: z
					.string()
					.min(8, "Informe sua senha de pelo menos 8 caracteres."),
			}),
		},
	});

	if (isPending) return <Loader label="Verificando sessão…" />;

	return (
		<Card className="w-full">
			<CardHeader>
				<CardTitle>
					<h1>Entrar na conta</h1>
				</CardTitle>
				<CardDescription>
					Use seu e-mail e sua senha para continuar.
				</CardDescription>
			</CardHeader>
			<CardContent>
				{error && (
					<p role="alert" className="text-destructive mb-4 text-sm">
						{error}
					</p>
				)}
				<form
					id="sign-in-form"
					onSubmit={(event) => {
						event.preventDefault();
						form.handleSubmit();
					}}
					className="flex flex-col gap-5"
				>
					<form.Field name="email">
						{(field) => (
							<div className="flex flex-col gap-2">
								<Label htmlFor="sign-in-email">E-mail</Label>
								<Input
									variant="comfortable"
									id="sign-in-email"
									name={field.name}
									type="email"
									autoComplete="email"
									required
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
									aria-invalid={field.state.meta.errors.length > 0}
									aria-describedby={
										field.state.meta.errors.length
											? "sign-in-email-error"
											: undefined
									}
								/>
								{field.state.meta.errors.length > 0 && (
									<p
										id="sign-in-email-error"
										className="text-destructive text-xs"
										role="alert"
									>
										{field.state.meta.errors[0]?.message}
									</p>
								)}
							</div>
						)}
					</form.Field>
					<form.Field name="password">
						{(field) => (
							<div className="flex flex-col gap-2">
								<div className="flex items-center justify-between gap-3">
									<Label htmlFor="sign-in-password">Senha</Label>
									<Link
										to="/forgot-password"
										className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center text-xs underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
									>
										Esqueci minha senha
									</Link>
								</div>
								<Input
									variant="comfortable"
									id="sign-in-password"
									name={field.name}
									type="password"
									autoComplete="current-password"
									required
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
									aria-invalid={field.state.meta.errors.length > 0}
									aria-describedby={
										field.state.meta.errors.length
											? "sign-in-password-error"
											: undefined
									}
								/>
								{field.state.meta.errors.length > 0 && (
									<p
										id="sign-in-password-error"
										className="text-destructive text-xs"
										role="alert"
									>
										{field.state.meta.errors[0]?.message}
									</p>
								)}
							</div>
						)}
					</form.Field>
					<form.Subscribe
						selector={(state) => ({
							canSubmit: state.canSubmit,
							isSubmitting: state.isSubmitting,
						})}
					>
						{({ canSubmit, isSubmitting }) => (
							<Button
								size="lg"
								type="submit"
								disabled={!canSubmit || isSubmitting}
								className="w-full"
							>
								{isSubmitting ? "Entrando…" : "Entrar"}
							</Button>
						)}
					</form.Subscribe>
				</form>
			</CardContent>
			{hasInvite && (
				<CardFooter>
					<p className="text-muted-foreground text-xs">
						Recebeu um convite?{" "}
						<Button type="button" variant="link" onClick={onSwitchToSignUp}>
							Criar conta
						</Button>
					</p>
				</CardFooter>
			)}
		</Card>
	);
}
