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
import { Link, useNavigate } from "@tanstack/react-router";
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

const signInSchema = z.object({
	email: emailField(),
	password: passwordField("Informe sua senha de pelo menos 8 caracteres."),
});

type SignInValues = z.infer<typeof signInSchema>;

export default function SignInForm({
	hasInvite,
	onSwitchToSignUp,
}: {
	hasInvite: boolean;
	onSwitchToSignUp: () => void;
}) {
	const [error, setError] = useState("");
	const navigate = useNavigate({ from: "/" });
	const queryClient = useQueryClient();
	const { isPending } = authClient.useSession();
	const form = useForm<SignInValues>({
		resolver: zodResolver(signInSchema),
		defaultValues: { email: "", password: "" },
	});

	async function signIn(values: SignInValues) {
		setError("");
		await authClient.signIn.email(values, {
			onSuccess: () => {
				// The guard cached "signed out" on the way here.
				queryClient.removeQueries({ queryKey: sessionQueryKey });
				navigate({ to: "/dashboard" });
				toast.success("Login realizado");
			},
			onError: () => {
				setError(
					"Não foi possível entrar. Confira seu e-mail e sua senha e tente novamente. Se precisar de ajuda, responda à mensagem em que recebeu seu convite.",
				);
			},
		});
	}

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
				<FormProvider {...form}>
					<form
						id="sign-in-form"
						noValidate
						onSubmit={form.handleSubmit(signIn)}
						className="flex flex-col gap-5"
					>
						<FormTextField<SignInValues>
							name="email"
							id="sign-in-email"
							label="E-mail"
							type="email"
							autoComplete="email"
						/>
						<FormTextField<SignInValues>
							name="password"
							id="sign-in-password"
							label="Senha"
							type="password"
							autoComplete="current-password"
							labelAside={
								<Link
									to="/forgot-password"
									className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center text-xs underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
								>
									Esqueci minha senha
								</Link>
							}
						/>
						<Button
							size="lg"
							type="submit"
							disabled={form.formState.isSubmitting}
							className="w-full"
						>
							{form.formState.isSubmitting ? "Entrando…" : "Entrar"}
						</Button>
					</form>
				</FormProvider>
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
