import { Input } from "@fiscal-de-bolso/ui/components/input";
import type { FormEvent, RefObject } from "react";
import { Button } from "@/components/ui/button";
import type { StatusNotice } from "@/lib/status-notice";
import { useSendInvite } from "./admin-queries";

type InviteFormProps = {
	email: string;
	onEmailChange: (email: string) => void;
	emailInputRef: RefObject<HTMLInputElement | null>;
	notice: StatusNotice;
};

export function InviteForm({
	email,
	onEmailChange,
	emailInputRef,
	notice,
}: InviteFormProps) {
	const sendInvite = useSendInvite();

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		notice.clear();
		sendInvite.mutate(email, {
			onSuccess: () => {
				notice.show("invite", `Convite enviado para ${email}.`);
				onEmailChange("");
			},
			onError: (error) => notice.show("invite", error.message),
		});
	}

	return (
		<>
			<form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
				<label
					htmlFor="invite-email"
					className="flex w-full min-w-0 flex-col gap-1 text-sm sm:w-80"
				>
					E-mail do convidado
					<Input
						ref={emailInputRef}
						id="invite-email"
						readOnly={sendInvite.isPending}
						type="email"
						variant="comfortable"
						required
						value={email}
						maxLength={254}
						onChange={(event) => onEmailChange(event.target.value)}
					/>
				</label>
				<Button size="lg" type="submit" disabled={sendInvite.isPending}>
					Enviar convite
				</Button>
			</form>
			{notice.feedback("invite", sendInvite.isPending)}
		</>
	);
}
