import { Button } from "@fiscal-de-bolso/ui/components/button";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { Label } from "@fiscal-de-bolso/ui/components/label";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { usePublicRouteMotion } from "@/lib/animation/use-public-route-motion";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/forgot-password")({
	component: ForgotPassword,
});

function ForgotPassword() {
	const motionScope = usePublicRouteMotion();
	const [email, setEmail] = useState("");
	const [pending, setPending] = useState(false);
	const [sent, setSent] = useState(false);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setPending(true);
		try {
			const { error } = await authClient.requestPasswordReset({
				email,
				redirectTo: `${window.location.origin}/reset-password`,
			});
			if (error) throw error;
			setSent(true);
		} catch {
			toast.error("Não foi possível solicitar a redefinição. Tente novamente.");
		} finally {
			setPending(false);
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
				<form onSubmit={submit} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="email">E-mail</Label>
						<Input
							id="email"
							type="email"
							required
							value={email}
							onChange={(event) => setEmail(event.target.value)}
						/>
					</div>
					<Button type="submit" disabled={pending} className="w-full">
						{pending ? "Enviando..." : "Enviar link"}
					</Button>
				</form>
			)}
			<Link to="/login" className="mt-4 inline-block text-sm underline">
				Voltar ao login
			</Link>
		</main>
	);
}
