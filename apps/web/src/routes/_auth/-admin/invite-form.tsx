import { Input } from "@fiscal-de-bolso/ui/components/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { type RefObject, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { emailField } from "@/lib/form-schemas";
import type { StatusNotice } from "@/lib/status-notice";
import { useSendInvite } from "./admin-queries";

const inviteSchema = z.object({
	email: emailField({ missingMessage: "Informe o e-mail do convidado." }),
});

type InviteValues = z.infer<typeof inviteSchema>;

/** An e-mail to place in the field; a new object each time, so the same
 * address can be offered twice in a row. */
export type InvitePrefill = { email: string };

type InviteFormProps = {
	prefill: InvitePrefill | null;
	emailInputRef: RefObject<HTMLInputElement | null>;
	notice: StatusNotice;
};

export function InviteForm({
	prefill,
	emailInputRef,
	notice,
}: InviteFormProps) {
	const sendInvite = useSendInvite();
	const form = useForm<InviteValues>({
		resolver: zodResolver(inviteSchema),
		defaultValues: { email: "" },
	});
	const { ref: registerEmailRef, ...emailRegistration } =
		form.register("email");
	const emailError = form.formState.errors.email?.message;

	useEffect(() => {
		if (prefill)
			form.setValue("email", prefill.email, {
				shouldDirty: true,
				shouldValidate: true,
			});
	}, [prefill, form]);

	function handleValidSubmit({ email }: InviteValues) {
		notice.clear();
		sendInvite.mutate(email, {
			onSuccess: () => {
				notice.show("invite", `Convite enviado para ${email}.`);
				form.reset();
			},
			onError: (error) => notice.show("invite", error.message),
		});
	}

	return (
		<>
			<form
				onSubmit={form.handleSubmit(handleValidSubmit)}
				noValidate
				className="flex flex-wrap items-end gap-3"
			>
				<div className="flex w-full min-w-0 flex-col gap-1 text-sm sm:w-80">
					<label htmlFor="invite-email">E-mail do convidado</label>
					<Input
						{...emailRegistration}
						ref={(element) => {
							registerEmailRef(element);
							emailInputRef.current = element;
						}}
						id="invite-email"
						readOnly={sendInvite.isPending}
						type="email"
						variant="comfortable"
						maxLength={254}
						aria-invalid={emailError ? true : undefined}
						aria-describedby={emailError ? "invite-email-error" : undefined}
					/>
				</div>
				<Button size="lg" type="submit" disabled={sendInvite.isPending}>
					Enviar convite
				</Button>
				{emailError ? (
					<p
						id="invite-email-error"
						role="alert"
						className="text-destructive w-full text-sm"
					>
						{emailError}
					</p>
				) : null}
			</form>
			{notice.feedback("invite", sendInvite.isPending)}
		</>
	);
}
