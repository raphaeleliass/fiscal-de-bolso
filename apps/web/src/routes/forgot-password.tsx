import { Button } from "@fiscal-de-bolso/ui/components/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormTextField } from "@/components/form-text-field";
import { usePublicRouteMotion } from "@/lib/animation/use-public-route-motion";
import { authClient } from "@/lib/auth-client";
import { emailField } from "@/lib/form-schemas";

const forgotPasswordSchema = z.object({ email: emailField() });

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const Route = createFileRoute("/forgot-password")({
	component: ForgotPassword,
});

function ForgotPassword() {
	const motionScope = usePublicRouteMotion();
	const [sent, setSent] = useState(false);
	const form = useForm<ForgotPasswordValues>({
		resolver: zodResolver(forgotPasswordSchema),
		defaultValues: { email: "" },
	});
	const isSubmitting = form.formState.isSubmitting;

	async function requestReset({ email }: ForgotPasswordValues) {
		try {
			const { error } = await authClient.requestPasswordReset({
				email,
				redirectTo: `${window.location.origin}/reset-password`,
			});
			if (error) throw error;
			setSent(true);
		} catch {
			toast.error("Não foi possível solicitar a redefinição. Tente novamente.");
		}
	}

	return (
		<main
			id="conteudo"
			ref={motionScope}
			className="mx-auto mt-10 w-full max-w-md p-6"
		>
			<h1 className="mb-6 text-3xl font-bold">Redefinir senha</h1>
			{sent ? (
				<p>
					Se este e-mail estiver cadastrado, você receberá um link para
					redefinir sua senha.
				</p>
			) : (
				<FormProvider {...form}>
					<form
						noValidate
						onSubmit={form.handleSubmit(requestReset)}
						className="space-y-4"
					>
						<FormTextField<ForgotPasswordValues>
							name="email"
							id="email"
							label="E-mail"
							type="email"
							autoComplete="email"
						/>
						<Button type="submit" disabled={isSubmitting} className="w-full">
							{isSubmitting ? "Enviando…" : "Enviar link"}
						</Button>
					</form>
				</FormProvider>
			)}
			<Link to="/login" className="mt-4 inline-block text-sm underline">
				Voltar ao login
			</Link>
		</main>
	);
}
