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
import { passwordField } from "@/lib/form-schemas";

const resetPasswordSchema = z.object({
	password: passwordField("Use uma senha de pelo menos 8 caracteres."),
});

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const Route = createFileRoute("/reset-password")({
	component: ResetPassword,
});

function ResetPassword() {
	const motionScope = usePublicRouteMotion();
	const token = new URLSearchParams(window.location.search).get("token");
	const [done, setDone] = useState(false);
	const form = useForm<ResetPasswordValues>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: { password: "" },
	});
	const isSubmitting = form.formState.isSubmitting;

	async function savePassword({ password }: ResetPasswordValues) {
		if (!token) return;
		try {
			const { error } = await authClient.resetPassword({
				token,
				newPassword: password,
			});
			if (error) throw error;
			setDone(true);
		} catch {
			toast.error("Link inválido ou expirado. Solicite um novo link.");
		}
	}

	return (
		<main
			id="conteudo"
			ref={motionScope}
			className="mx-auto mt-10 w-full max-w-md p-6"
		>
			<h1 className="mb-6 text-3xl font-bold">Nova senha</h1>
			{done ? (
				<p>
					Senha alterada.{" "}
					<Link to="/login" className="underline">
						Entrar
					</Link>
				</p>
			) : token ? (
				<FormProvider {...form}>
					<form
						noValidate
						onSubmit={form.handleSubmit(savePassword)}
						className="space-y-4"
					>
						<FormTextField<ResetPasswordValues>
							name="password"
							id="password"
							label="Nova senha"
							type="password"
							autoComplete="new-password"
							description="Pelo menos 8 caracteres."
						/>
						<Button type="submit" disabled={isSubmitting} className="w-full">
							{isSubmitting ? "Salvando…" : "Salvar senha"}
						</Button>
					</form>
				</FormProvider>
			) : (
				<p>
					Link inválido.{" "}
					<Link to="/forgot-password" className="underline">
						Solicitar outro link
					</Link>
				</p>
			)}
		</main>
	);
}
