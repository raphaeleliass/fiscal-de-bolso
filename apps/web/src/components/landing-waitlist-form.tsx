import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { requestWaitlist } from "@/components/landing-waitlist-request";
import { Button } from "@/components/ui/button";
import { ENV } from "@/env.public";

type WaitlistState =
	| { status: "idle" }
	| { status: "loading" }
	| { status: "error"; message: string; isInvalidEmail: boolean }
	| { status: "joined"; email: string };

const incompleteEmailMessage =
	"Confira se o e-mail está completo, como voce@exemplo.com.";

function describeFailedResponse(responseStatus: number) {
	if (responseStatus === 400 || responseStatus === 422) {
		return { message: incompleteEmailMessage, isInvalidEmail: true };
	}
	if (responseStatus === 429) {
		return {
			message:
				"Muitas tentativas de inscrição. Aguarde alguns minutos e tente novamente.",
			isInvalidEmail: false,
		};
	}
	return {
		message:
			"Não foi possível concluir a inscrição agora. Seu e-mail continua no campo; tente novamente mais tarde.",
		isInvalidEmail: false,
	};
}

export function LandingWaitlistForm() {
	const [email, setEmail] = useState("");
	const [waitlistState, setWaitlistState] = useState<WaitlistState>({
		status: "idle",
	});

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (waitlistState.status === "loading") return;
		// The form uses noValidate so the browser bubble (in the browser's own
		// language and style) doesn't appear on top of this message.
		const emailInput = event.currentTarget.elements.namedItem("email");
		if (emailInput instanceof HTMLInputElement && !emailInput.validity.valid) {
			setWaitlistState({
				status: "error",
				message: emailInput.validity.valueMissing
					? "Informe seu e-mail."
					: incompleteEmailMessage,
				isInvalidEmail: true,
			});
			emailInput.focus();
			return;
		}
		setWaitlistState({ status: "loading" });
		try {
			const response = await requestWaitlist(
				`${ENV.VITE_SERVER_URL}/api/waitlist`,
				email,
			);
			if (!response.ok) {
				setWaitlistState({
					status: "error",
					...describeFailedResponse(response.status),
				});
				return;
			}
			setWaitlistState({ status: "joined", email: email.trim() });
		} catch (error) {
			setWaitlistState({
				status: "error",
				message:
					error instanceof DOMException && error.name === "TimeoutError"
						? "A resposta demorou mais que o esperado. Sua inscrição não foi confirmada. Tente novamente."
						: "Não foi possível confirmar sua inscrição. Confira sua conexão e tente novamente.",
				isInvalidEmail: false,
			});
		}
	}

	function handleUseAnotherEmail() {
		setEmail("");
		setWaitlistState({ status: "idle" });
	}

	if (waitlistState.status === "joined") {
		return (
			<WaitlistConfirmation
				email={waitlistState.email}
				onUseAnotherEmail={handleUseAnotherEmail}
			/>
		);
	}

	const isLoading = waitlistState.status === "loading";
	const errorMessage =
		waitlistState.status === "error" ? waitlistState.message : "";
	const isInvalidEmail =
		waitlistState.status === "error" && waitlistState.isInvalidEmail;

	return (
		<form onSubmit={handleSubmit} noValidate>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="waitlist-email">Seu e-mail</FieldLabel>
					<Input
						id="waitlist-email"
						type="email"
						name="email"
						variant="comfortable"
						autoComplete="email"
						required
						maxLength={254}
						value={email}
						readOnly={isLoading}
						aria-describedby="waitlist-feedback waitlist-help"
						aria-invalid={isInvalidEmail || undefined}
						onChange={(event) => {
							setEmail(event.target.value);
							if (waitlistState.status === "error") {
								setWaitlistState({ status: "idle" });
							}
						}}
						placeholder="voce@exemplo.com"
					/>
					<p
						id="waitlist-feedback"
						aria-live="polite"
						className="landing-feedback"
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
					</p>
					<FieldDescription id="waitlist-help">
						Usaremos seu e-mail só para avisar sobre o acesso. Você pode
						removê-lo da lista quando quiser.{" "}
						<Link to="/privacidade" className="underline underline-offset-4">
							Como tratamos seu e-mail
						</Link>
					</FieldDescription>
				</Field>
				<Field>
					<Button type="submit" size="lg" disabled={isLoading}>
						{isLoading ? "Enviando…" : "Entrar na lista de espera"}
					</Button>
				</Field>
			</FieldGroup>
		</form>
	);
}

type WaitlistConfirmationProps = {
	email: string;
	onUseAnotherEmail: () => void;
};

function WaitlistConfirmation({
	email,
	onUseAnotherEmail,
}: WaitlistConfirmationProps) {
	const headingRef = useRef<HTMLHeadingElement>(null);

	// The form that had focus is gone; move focus to the result so keyboard and
	// screen reader users land on it instead of the top of the page.
	useEffect(() => {
		headingRef.current?.focus();
	}, []);

	return (
		<div className="landing-confirmation" role="status">
			<RiCheckLine aria-hidden="true" className="size-6 shrink-0" />
			<div className="flex min-w-0 flex-col items-start gap-3">
				<h3 ref={headingRef} tabIndex={-1}>
					Pronto, você está na lista.
				</h3>
				<p>
					Quando houver uma vaga, o convite chega em{" "}
					<strong className="[overflow-wrap:anywhere]">{email}</strong>. Não é
					preciso fazer mais nada até lá.
				</p>
				<Button
					variant="link"
					size="lg"
					className="h-11 px-0"
					onClick={onUseAnotherEmail}
				>
					Usar outro e-mail
				</Button>
			</div>
		</div>
	);
}
