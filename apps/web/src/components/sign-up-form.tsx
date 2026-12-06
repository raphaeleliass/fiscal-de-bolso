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
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import z from "zod";
import { Button } from "@/components/ui/button";

import { authClient } from "@/lib/auth-client";
import Loader from "./loader";

export default function SignUpForm({
	invite,
	onSwitchToSignIn,
}: {
	invite: string | null;
	onSwitchToSignIn: () => void;
}) {
	const [error, setError] = useState("");
	const navigate = useNavigate({ from: "/" });
	const { isPending } = authClient.useSession();
	const form = useForm({
		defaultValues: { name: "", email: "", password: "" },
		onSubmit: async ({ value }) => {
			setError("");
			await authClient.signUp.email(value, {
				headers: { "x-invitation-token": invite ?? "" },
				onSuccess: () => {
					navigate({ to: "/dashboard" });
					toast.success("Conta criada. Aguarde a aprovação do administrador.");
				},
				onError: () => {
					setError(
						"Não foi possível continuar. Confira seus dados e tente novamente. Se o problema persistir, contate o administrador.",
					);
				},
			});
		},
		validators: {
			onSubmit: z.object({
				name: z.string().min(2, "Informe seu nome."),
				email: z.email("Informe um e-mail válido."),
				password: z
					.string()
					.min(8, "Use uma senha de pelo menos 8 caracteres."),
			}),
		},
	});

	if (isPending) return <Loader />;

	return (
		<Card className="w-full">
			<CardHeader>
				<CardTitle>{invite ? "Criar conta" : "Cadastro por convite"}</CardTitle>
				<CardDescription>
					{invite
						? "Preencha seus dados para aceitar o convite."
						: "Você precisa de um convite para criar sua conta."}
				</CardDescription>
			</CardHeader>
			{invite && (
				<CardContent>
					{error && (
						<p role="alert" className="text-destructive mb-4 text-sm">
							{error}
						</p>
					)}
					<form
						id="sign-up-form"
						onSubmit={(event) => {
							event.preventDefault();
							form.handleSubmit();
						}}
						className="flex flex-col gap-5"
					>
						<form.Field name="name">
							{(field) => (
								<div className="flex flex-col gap-2">
									<Label htmlFor="sign-up-name">Nome</Label>
									<Input
										variant="comfortable"
										id="sign-up-name"
										name={field.name}
										autoComplete="name"
										required
										minLength={2}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(event) => field.handleChange(event.target.value)}
										aria-invalid={field.state.meta.errors.length > 0}
										aria-describedby={
											field.state.meta.errors.length
												? "sign-up-name-error"
												: undefined
										}
									/>
									{field.state.meta.errors.length > 0 && (
										<p
											id="sign-up-name-error"
											className="text-destructive text-xs"
											role="alert"
										>
											{field.state.meta.errors[0]?.message}
										</p>
									)}
								</div>
							)}
						</form.Field>
						<form.Field name="email">
							{(field) => (
								<div className="flex flex-col gap-2">
									<Label htmlFor="sign-up-email">E-mail do convite</Label>
									<Input
										variant="comfortable"
										id="sign-up-email"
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
												? "sign-up-email-error"
												: undefined
										}
									/>
									{field.state.meta.errors.length > 0 && (
										<p
											id="sign-up-email-error"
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
									<Label htmlFor="sign-up-password">Senha</Label>
									<Input
										variant="comfortable"
										id="sign-up-password"
										name={field.name}
										type="password"
										autoComplete="new-password"
										required
										minLength={8}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(event) => field.handleChange(event.target.value)}
										aria-invalid={field.state.meta.errors.length > 0}
										aria-describedby={
											field.state.meta.errors.length
												? "sign-up-password-error"
												: undefined
										}
									/>
									{field.state.meta.errors.length > 0 ? (
										<p
											id="sign-up-password-error"
											className="text-destructive text-xs"
											role="alert"
										>
											{field.state.meta.errors[0]?.message}
										</p>
									) : (
										<p className="text-muted-foreground text-xs">
											Pelo menos 8 caracteres.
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
									{isSubmitting ? "Criando conta…" : "Criar conta"}
								</Button>
							)}
						</form.Subscribe>
					</form>
				</CardContent>
			)}
			<CardFooter>
				<p className="text-muted-foreground text-xs">
					Já tem uma conta?{" "}
					<Button type="button" variant="link" onClick={onSwitchToSignIn}>
						Entrar
					</Button>
				</p>
			</CardFooter>
		</Card>
	);
}
