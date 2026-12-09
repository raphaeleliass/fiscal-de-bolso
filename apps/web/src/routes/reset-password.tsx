import { Button } from "@fiscal-de-bolso/ui/components/button";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { Label } from "@fiscal-de-bolso/ui/components/label";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { usePublicRouteMotion } from "@/lib/animation/use-public-route-motion";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/reset-password")({
	component: ResetPassword,
});

function ResetPassword() {
	const motionScope = usePublicRouteMotion();
	const token = new URLSearchParams(window.location.search).get("token");
	const [password, setPassword] = useState("");
	const [pending, setPending] = useState(false);
	const [done, setDone] = useState(false);

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!token) return;
		setPending(true);
		try {
			const { error } = await authClient.resetPassword({
				token,
				newPassword: password,
			});
			if (error) throw error;
			setDone(true);
		} catch {
			toast.error("Link inválido ou expirado. Solicite um novo link.");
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
			<h1 className="mb-6 text-3xl font-bold">Nova senha</h1>
			{done ? (
				<p>
					Senha alterada.{" "}
					<Link to="/login" className="underline">
						Entrar
					</Link>
				</p>
			) : token ? (
				<form onSubmit={submit} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="password">Nova senha</Label>
						<Input
							id="password"
							type="password"
							required
							minLength={8}
							autoComplete="new-password"
							value={password}
							onChange={(event) => setPassword(event.target.value)}
						/>
					</div>
					<Button type="submit" disabled={pending} className="w-full">
						{pending ? "Salvando..." : "Salvar senha"}
					</Button>
				</form>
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
