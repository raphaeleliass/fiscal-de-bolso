import { Input } from "@fiscal-de-bolso/ui/components/input";
import type { FormEvent, RefObject } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { useAction } from "@/lib/use-action";

type InviteFormProps = {
	email: string;
	onEmailChange: (email: string) => void;
	emailInputRef: RefObject<HTMLInputElement | null>;
	action: ReturnType<typeof useAction>;
};

export function InviteForm({
	email,
	onEmailChange,
	emailInputRef,
	action,
}: InviteFormProps) {
	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		void action.run(
			"invite",
			() =>
				api("/api/admin/invitations", {
					method: "POST",
					body: JSON.stringify({ email }),
				}),
			`Convite enviado para ${email}.`,
			() => onEmailChange(""),
		);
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
						readOnly={action.busy === "invite"}
						type="email"
						variant="comfortable"
						required
						value={email}
						maxLength={254}
						onChange={(event) => onEmailChange(event.target.value)}
					/>
				</label>
				<Button size="lg" type="submit" disabled={!!action.busy}>
					Enviar convite
				</Button>
			</form>
			{action.feedback("invite")}
		</>
	);
}
