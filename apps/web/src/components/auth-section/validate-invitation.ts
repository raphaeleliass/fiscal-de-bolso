import { ENV } from "@/env.public";

export type InvitationCheck =
	| { valid: true; emailHint?: string }
	| { valid: false };

/** Asks the server whether an invite link can still be used. */
export async function validateInvitation(
	token: string,
	signal?: AbortSignal,
): Promise<InvitationCheck> {
	const response = await fetch(
		`${ENV.VITE_SERVER_URL}/api/invitations/validate`,
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ token }),
			signal,
		},
	);
	if (!response.ok)
		throw new Error(`Invitation check failed: ${response.status}`);
	return response.json();
}
