import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { cn } from "cn";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import {
	connectionErrorMessage,
	describeRequestFailure,
} from "@/components/auth-section/auth-errors";
import {
	AuthBackLink,
	AuthError,
	AuthSection,
} from "@/components/auth-section/auth-section";
import { useDesktopAutofocus } from "@/components/auth-section/use-desktop-autofocus";
import { FormTextField } from "@/components/form-text-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { passwordField } from "@/lib/form-schemas";

const resetPasswordSchema = z.object({
	password: passwordField("Use uma senha de pelo menos 8 caracteres."),
});

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const Route = createFileRoute("/reset-password")({
	component: ResetPassword,
});

function ResetPassword() {
	const token = new URLSearchParams(window.location.search).get("token");
	const [done, setDone] = useState(false);
	// A dead link and a failed request need different ways out.
	const [error, setError] = useState<{
		message: string;
		isLinkProblem: boolean;
	} | null>(null);
	const form = useForm<ResetPasswordValues>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: { password: "" },
	});
	const isSubmitting = form.formState.isSubmitting;
	useDesktopAutofocus(() => form.setFocus("password"));

	async function savePassword({ password }: ResetPasswordValues) {
		if (!token) return;
		setError(null);
		try {
			const { error: resetError } = await authClient.resetPassword({
				token,
				newPassword: password,
			});
			if (resetError) {
				const requestMessage = describeRequestFailure(resetError);
				setError(
					requestMessage
						? { message: requestMessage, isLinkProblem: false }
						: {
								message: "Link inválido ou expirado. Solicite um novo link.",
								isLinkProblem: true,
							},
				);
				return;
			}
		} catch {
			setError({ message: connectionErrorMessage, isLinkProblem: false });
			return;
		}
		setDone(true);
	}

	const fullWidthLink = cn(buttonVariants({ size: "lg" }), "w-full");

	return (
		<AuthSection
			stateKey={done ? "password-saved" : token ? "new-password" : "bad-link"}
			title={done ? "Senha alterada" : token ? "Nova senha" : "Link inválido"}
			description={
				done
					? "Use a nova senha para entrar na sua conta."
					: token
						? "Ao salvar, as sessões abertas em outros aparelhos são encerradas."
						: "Este link de redefinição não funciona mais. Peça um novo para continuar."
			}
			hasPanel={Boolean(token) && !done}
		>
			{done ? (
				<Link to="/login" className={fullWidthLink}>
					Entrar
				</Link>
			) : token ? (
				<>
					{error && (
						<AuthError>
							{error.message}
							{error.isLinkProblem && (
								<>
									{" "}
									<Link
										to="/forgot-password"
										className="underline underline-offset-4"
									>
										Solicitar outro link
									</Link>
								</>
							)}
						</AuthError>
					)}
					<FormProvider {...form}>
						<form
							noValidate
							onSubmit={form.handleSubmit(savePassword)}
							className="flex flex-col gap-5"
						>
							<FormTextField<ResetPasswordValues>
								name="password"
								id="password"
								label="Nova senha"
								type="password"
								autoComplete="new-password"
								description="Pelo menos 8 caracteres."
							/>
							<Button
								size="lg"
								type="submit"
								disabled={isSubmitting}
								className="w-full"
							>
								{isSubmitting ? "Salvando…" : "Salvar senha"}
							</Button>
						</form>
					</FormProvider>
					<AuthBackLink />
				</>
			) : (
				<>
					<Link to="/forgot-password" className={fullWidthLink}>
						Solicitar outro link
					</Link>
					<AuthBackLink />
				</>
			)}
		</AuthSection>
	);
}
