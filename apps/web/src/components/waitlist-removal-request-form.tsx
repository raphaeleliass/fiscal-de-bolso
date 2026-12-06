import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { ENV } from "@/env.public";

type RequestState =
	| { status: "idle" }
	| { status: "loading" }
	| { status: "sent"; email: string }
	| { status: "error"; message: string };

const requestTimeoutMs = 15_000;

export function WaitlistRemovalRequestForm() {
	const [email, setEmail] = useState("");
	const [requestState, setRequestState] = useState<RequestState>({
		status: "idle",
	});

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (requestState.status === "loading") return;
		const emailInput = event.currentTarget.elements.namedItem("email");
		if (emailInput instanceof HTMLInputElement && !emailInput.validity.valid) {
			setRequestState({
				status: "error",
				message: emailInput.validity.valueMissing
					? "Informe o e-mail que você cadastrou."
					: "Confira se o e-mail está completo, como voce@exemplo.com.",
			});
			return;
		}
		setRequestState({ status: "loading" });
		try {
			const response = await fetch(
				`${ENV.VITE_SERVER_URL}/api/waitlist/removal-request`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ email }),
					signal: AbortSignal.timeout(requestTimeoutMs),
				},
			);
			if (!response.ok) {
				setRequestState({
					status: "error",
					message:
						response.status === 400 || response.status === 422
							? "Confira se o e-mail está completo, como voce@exemplo.com."
							: "Não foi possível enviar o link agora. Tente novamente mais tarde.",
				});
				return;
			}
			setRequestState({ status: "sent", email: email.trim() });
		} catch {
			setRequestState({
				status: "error",
				message:
					"Não foi possível enviar o pedido. Confira sua conexão e tente novamente.",
			});
		}
	}

	if (requestState.status === "sent") {
		return (
			<div
				role="status"
				className="border-border flex items-start gap-3 border p-4"
			>
				<RiCheckLine aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
				<p>
					Se <strong>{requestState.email}</strong> estiver na lista de espera,
					você vai receber um link para confirmar a remoção. O link vale por 24
					horas.
				</p>
			</div>
		);
	}

	const errorMessage =
		requestState.status === "error" ? requestState.message : "";

	return (
		<form onSubmit={handleSubmit} noValidate>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="removal-email">E-mail cadastrado</FieldLabel>
					<Input
						id="removal-email"
						type="email"
						name="email"
						variant="comfortable"
						autoComplete="email"
						required
						maxLength={254}
						value={email}
						readOnly={requestState.status === "loading"}
						aria-invalid={errorMessage ? true : undefined}
						aria-describedby="removal-feedback"
						onChange={(event) => {
							setEmail(event.target.value);
							if (requestState.status === "error") {
								setRequestState({ status: "idle" });
							}
						}}
						placeholder="voce@exemplo.com"
					/>
					<FieldDescription
						id="removal-feedback"
						aria-live="polite"
						className="text-destructive flex min-h-5 items-start gap-2"
					>
						{errorMessage ? (
							<>
								<RiErrorWarningLine
									aria-hidden="true"
									className="mt-0.5 size-4 shrink-0"
								/>
								<span>{errorMessage}</span>
							</>
						) : null}
					</FieldDescription>
				</Field>
				<Field>
					<Button
						type="submit"
						size="lg"
						variant="outline"
						disabled={requestState.status === "loading"}
					>
						{requestState.status === "loading"
							? "Enviando…"
							: "Enviar link de remoção"}
					</Button>
				</Field>
			</FieldGroup>
		</form>
	);
}
