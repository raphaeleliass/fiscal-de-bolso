import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import {
	connectionErrorMessage,
	describeRequestFailure,
} from "@/components/auth-section/auth-errors";
import { AuthFact } from "@/components/auth-section/auth-fact";
import {
	AuthBackLink,
	AuthError,
	AuthSection,
} from "@/components/auth-section/auth-section";
import { useDesktopAutofocus } from "@/components/auth-section/use-desktop-autofocus";
import { FormTextField } from "@/components/form-text-field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { emailField } from "@/lib/form-schemas";

const forgotPasswordSchema = z.object({ email: emailField() });

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const Route = createFileRoute("/forgot-password")({
	component: ForgotPassword,
});

// Matches the e-mail provider's pace and keeps "Reenviar" from flooding the inbox.
const resendCooldownSeconds = 60;

/** Counts down to zero once per second while above zero. */
function useCountdown() {
	const [secondsLeft, setSecondsLeft] = useState(0);
	useEffect(() => {
		if (secondsLeft <= 0) return;
		const timeout = setTimeout(() => setSecondsLeft((left) => left - 1), 1000);
		return () => clearTimeout(timeout);
	}, [secondsLeft]);
	return [secondsLeft, setSecondsLeft] as const;
}

function ForgotPassword() {
	const [sentTo, setSentTo] = useState<string | null>(null);
	const [error, setError] = useState("");
	const [isResending, setIsResending] = useState(false);
	const [secondsUntilResend, setSecondsUntilResend] = useCountdown();
	const form = useForm<ForgotPasswordValues>({
		resolver: zodResolver(forgotPasswordSchema),
		defaultValues: { email: "" },
	});
	const isSubmitting = form.formState.isSubmitting;
	useDesktopAutofocus(() => form.setFocus("email"));

	async function sendResetLink(email: string) {
		setError("");
		try {
			const { error: requestError } = await authClient.requestPasswordReset({
				email,
				redirectTo: `${window.location.origin}/reset-password`,
			});
			if (requestError) {
				setError(
					describeRequestFailure(requestError) ??
						"Não foi possível enviar o link agora. Tente novamente.",
				);
				return;
			}
		} catch {
			setError(connectionErrorMessage);
			return;
		}
		setSentTo(email);
		setSecondsUntilResend(resendCooldownSeconds);
	}

	async function handleResend() {
		if (!sentTo) return;
		setIsResending(true);
		await sendResetLink(sentTo);
		setIsResending(false);
	}

	function handleUseAnotherEmail() {
		setError("");
		setSentTo(null);
	}

	return (
		<AuthSection
			stateKey={sentTo ? "reset-sent" : "reset-request"}
			title={sentTo ? "Confira seu e-mail" : "Redefinir senha"}
			description={
				sentTo
					? "Se este e-mail estiver cadastrado, você receberá um link para redefinir sua senha. Confira também a caixa de spam."
					: "Informe o e-mail da sua conta para receber um link de redefinição."
			}
			fact={
				sentTo && (
					<AuthFact variant="text" value={sentTo} caption="Link enviado para" />
				)
			}
			hasPanel={!sentTo}
		>
			{error && <AuthError>{error}</AuthError>}
			{sentTo ? (
				<>
					<Button
						type="button"
						size="lg"
						variant="outline"
						disabled={isResending || secondsUntilResend > 0}
						onClick={handleResend}
						className="w-full"
					>
						{isResending
							? "Reenviando…"
							: secondsUntilResend > 0
								? `Reenviar em ${secondsUntilResend}s`
								: "Reenviar link"}
					</Button>
					<button
						type="button"
						onClick={handleUseAnotherEmail}
						className="auth-back-link"
					>
						Usar outro e-mail
					</button>
				</>
			) : (
				<FormProvider {...form}>
					<form
						noValidate
						onSubmit={form.handleSubmit(({ email }) => sendResetLink(email))}
						className="flex flex-col gap-5"
					>
						<FormTextField<ForgotPasswordValues>
							name="email"
							id="email"
							label="E-mail"
							type="email"
							autoComplete="email"
						/>
						<Button
							size="lg"
							type="submit"
							disabled={isSubmitting}
							className="w-full"
						>
							{isSubmitting ? "Enviando…" : "Enviar link"}
						</Button>
					</form>
				</FormProvider>
			)}
			<AuthBackLink />
		</AuthSection>
	);
}
