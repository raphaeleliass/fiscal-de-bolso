import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@fiscal-de-bolso/ui/components/card";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormTextField } from "@/components/form-text-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { emailField, passwordField } from "@/lib/form-schemas";
import { sessionQueryKey } from "@/lib/session-query";
import Loader from "./loader";

const signUpSchema = z.object({
	name: z
		.string()
		.trim()
		.min(2, "Informe seu nome.")
		.max(100, "Use até 100 caracteres."),
	email: emailField(),
	password: passwordField("Use uma senha de pelo menos 8 caracteres."),
});

type SignUpValues = z.infer<typeof signUpSchema>;

export default function SignUpForm({
	invite,
	onSwitchToSignIn,
}: {
	invite: string | null;
	onSwitchToSignIn: () => void;
}) {
	const [error, setError] = useState("");
	const navigate = useNavigate({ from: "/" });
	const queryClient = useQueryClient();
	const { isPending } = authClient.useSession();
	const form = useForm<SignUpValues>({
		resolver: zodResolver(signUpSchema),
		defaultValues: { name: "", email: "", password: "" },
	});

	async function signUp(values: SignUpValues) {
		setError("");
		await authClient.signUp.email(values, {
			headers: { "x-invitation-token": invite ?? "" },
			onSuccess: () => {
				// The guard cached "signed out" on the way here.
				queryClient.removeQueries({ queryKey: sessionQueryKey });
				navigate({ to: "/dashboard" });
				toast.success("Conta criada. Aguarde a aprovação do administrador.");
			},
			onError: () => {
				setError(
					"Não foi possível continuar. Confira seus dados e tente novamente. Se o problema persistir, contate o administrador.",
				);
			},
		});
	}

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
					<FormProvider {...form}>
						<form
							id="sign-up-form"
							noValidate
							onSubmit={form.handleSubmit(signUp)}
							className="flex flex-col gap-5"
						>
							<FormTextField<SignUpValues>
								name="name"
								id="sign-up-name"
								label="Nome"
								autoComplete="name"
							/>
							<FormTextField<SignUpValues>
								name="email"
								id="sign-up-email"
								label="E-mail do convite"
								type="email"
								autoComplete="email"
							/>
							<FormTextField<SignUpValues>
								name="password"
								id="sign-up-password"
								label="Senha"
								type="password"
								autoComplete="new-password"
								description="Pelo menos 8 caracteres."
							/>
							<Button
								size="lg"
								type="submit"
								disabled={form.formState.isSubmitting}
								className="w-full"
							>
								{form.formState.isSubmitting ? "Criando conta…" : "Criar conta"}
							</Button>
						</form>
					</FormProvider>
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
