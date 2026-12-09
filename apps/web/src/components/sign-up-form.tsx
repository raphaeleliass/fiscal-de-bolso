import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
	classifySignUpFailure,
	connectionErrorMessage,
	describeSignUpFailure,
	type SignUpFailureKind,
} from "@/components/auth-section/auth-errors";
import { AuthError } from "@/components/auth-section/auth-section";
import { useDesktopAutofocus } from "@/components/auth-section/use-desktop-autofocus";
import { validateInvitation } from "@/components/auth-section/validate-invitation";
import { FormTextField } from "@/components/form-text-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { emailField, passwordField } from "@/lib/form-schemas";
import { sessionQueryKey } from "@/lib/session-query";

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

type SignUpError = { message: string; kind: SignUpFailureKind };

/** Re-checks the invite after a refusal; undefined when that also fails. */
async function isInviteStillValid(invite: string) {
	try {
		return (await validateInvitation(invite)).valid;
	} catch {
		return undefined;
	}
}

export default function SignUpForm({
	invite,
	emailHint,
	onSwitchToSignIn,
}: {
	invite: string;
	/** The invited address, masked (r•••@gmail.com), when the server sent it. */
	emailHint?: string;
	onSwitchToSignIn: () => void;
}) {
	const [error, setError] = useState<SignUpError | null>(null);
	const navigate = useNavigate({ from: "/" });
	const queryClient = useQueryClient();
	const form = useForm<SignUpValues>({
		resolver: zodResolver(signUpSchema),
		defaultValues: { name: "", email: "", password: "" },
	});
	useDesktopAutofocus(() => form.setFocus("name"));

	async function signUp(values: SignUpValues) {
		setError(null);
		try {
			const { error: signUpError } = await authClient.signUp.email(values, {
				headers: { "x-invitation-token": invite },
			});
			if (signUpError) {
				const inviteStillValid =
					signUpError.status === 403
						? await isInviteStillValid(invite)
						: undefined;
				const kind = classifySignUpFailure(signUpError, inviteStillValid);
				setError({
					kind,
					message: describeSignUpFailure(signUpError, kind, emailHint),
				});
				return;
			}
		} catch {
			// fetch itself rejected: offline, DNS, CORS.
			setError({ kind: "other", message: connectionErrorMessage });
			return;
		}
		// The guard cached "signed out" on the way here.
		queryClient.removeQueries({ queryKey: sessionQueryKey });
		navigate({ to: "/dashboard" });
		toast.success("Conta criada. Aguarde a aprovação do administrador.");
	}

	return (
		<>
			{error && (
				<AuthError>
					{error.message}
					{error.kind === "existing-account" && (
						<>
							{" "}
							<button
								type="button"
								onClick={onSwitchToSignIn}
								className="underline underline-offset-4"
							>
								Entrar
							</button>
						</>
					)}
				</AuthError>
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

			<p className="text-muted-foreground text-xs">
				Já tem uma conta?{" "}
				<Button type="button" variant="link" onClick={onSwitchToSignIn}>
					Entrar
				</Button>
			</p>
		</>
	);
}
