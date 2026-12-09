import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@fiscal-de-bolso/ui/components/field";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { RiCheckLine, RiErrorWarningLine } from "@remixicon/react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { requestWaitlist } from "@/components/landing-waitlist-request";
import { Button } from "@/components/ui/button";
import { ENV } from "@/env.public";
import { emailField } from "@/lib/form-schemas";

const incompleteEmailMessage =
	"Confira se o e-mail está completo, como voce@exemplo.com.";

const waitlistSchema = z.object({
	email: emailField({ invalidMessage: incompleteEmailMessage }),
});

type WaitlistValues = z.infer<typeof waitlistSchema>;

/** A failed sign-up, with whether the e-mail itself is what to fix. */
class WaitlistError extends Error {
	constructor(
		message: string,
		readonly isInvalidEmail = false,
	) {
		super(message);
	}
}

function describeFailedResponse(responseStatus: number) {
	if (responseStatus === 400 || responseStatus === 422)
		return new WaitlistError(incompleteEmailMessage, true);
	if (responseStatus === 429)
		return new WaitlistError(
			"Muitas tentativas de inscrição. Aguarde alguns minutos e tente novamente.",
		);
	return new WaitlistError(
		"Não foi possível concluir a inscrição agora. Seu e-mail continua no campo; tente novamente mais tarde.",
	);
}

async function joinWaitlist(email: string) {
	let response: Response;
	try {
		response = await requestWaitlist(
			`${ENV.VITE_SERVER_URL}/api/waitlist`,
			email,
		);
	} catch (error) {
		throw new WaitlistError(
			error instanceof DOMException && error.name === "TimeoutError"
				? "A resposta demorou mais que o esperado. Sua inscrição não foi confirmada. Tente novamente."
				: "Não foi possível confirmar sua inscrição. Confira sua conexão e tente novamente.",
		);
	}
	if (!response.ok) throw describeFailedResponse(response.status);
	return email;
}

export function LandingWaitlistForm() {
	// noValidate on the form keeps the browser's own bubble (in its language
	// and style) from covering these messages; Zod checks the e-mail instead.
	const form = useForm<WaitlistValues>({
		resolver: zodResolver(waitlistSchema),
		defaultValues: { email: "" },
	});
	const waitlist = useMutation<string, WaitlistError, string>({
		mutationFn: joinWaitlist,
	});
	const fieldError = form.formState.errors.email?.message;
	const errorMessage = fieldError ?? waitlist.error?.message ?? "";
	const isInvalidEmail =
		Boolean(fieldError) || Boolean(waitlist.error?.isInvalidEmail);

	function handleUseAnotherEmail() {
		form.reset();
		waitlist.reset();
	}

	if (waitlist.isSuccess) {
		return (
			<WaitlistConfirmation
				email={waitlist.data}
				onUseAnotherEmail={handleUseAnotherEmail}
			/>
		);
	}

	return (
		<form
			onSubmit={form.handleSubmit(({ email }) => waitlist.mutate(email))}
			noValidate
		>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="waitlist-email">Seu e-mail</FieldLabel>
					<Input
						{...form.register("email", {
							// Editing the e-mail clears the last server answer.
							onChange: () => waitlist.reset(),
						})}
						id="waitlist-email"
						type="email"
						variant="comfortable"
						autoComplete="email"
						maxLength={254}
						readOnly={waitlist.isPending}
						aria-describedby="waitlist-feedback waitlist-help"
						aria-invalid={isInvalidEmail || undefined}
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
					<Button type="submit" size="lg" disabled={waitlist.isPending}>
						{waitlist.isPending ? "Enviando…" : "Entrar na lista de espera"}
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
