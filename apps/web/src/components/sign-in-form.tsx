import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import {
	connectionErrorMessage,
	describeSignInFailure,
} from "@/components/auth-section/auth-errors";
import { AuthError } from "@/components/auth-section/auth-section";
import { useDesktopAutofocus } from "@/components/auth-section/use-desktop-autofocus";
import { FormTextField } from "@/components/form-text-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { emailField } from "@/lib/form-schemas";
import { sessionQueryKey } from "@/lib/session-query";

const signInSchema = z.object({
	email: emailField(),
	// Signing in only needs a password; the length rule is for new ones.
	password: z.string().min(1, "Informe sua senha."),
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
	const form = useForm<SignInValues>({
		resolver: zodResolver(signInSchema),
		defaultValues: { email: "", password: "" },
	});
	useDesktopAutofocus(() => form.setFocus("email"));

	async function signIn(values: SignInValues) {
		setError("");
		try {
			const { error: signInError } = await authClient.signIn.email(values);
			if (signInError) {
				setError(describeSignInFailure(signInError));
				return;
			}
		} catch {
			// fetch itself rejected: offline, DNS, CORS.
			setError(connectionErrorMessage);
			return;
		}
		// The guard cached "signed out" on the way here.
		queryClient.removeQueries({ queryKey: sessionQueryKey });
		// Landing on the dashboard is the confirmation; no toast needed.
		navigate({ to: "/dashboard" });
	}

	return (
		<>
			{error && <AuthError>{error}</AuthError>}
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
								// The 44px hit area overhangs the row instead of stretching it.
								className="text-muted-foreground hover:text-foreground focus-visible:outline-ring -my-3.5 inline-flex min-h-11 items-center text-xs underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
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
			{hasInvite && (
				<p className="text-muted-foreground text-xs">
					Recebeu um convite?{" "}
					<Button type="button" variant="link" onClick={onSwitchToSignUp}>
						Criar conta
					</Button>
				</p>
			)}
		</>
	);
}
