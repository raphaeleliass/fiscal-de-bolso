export type Access = {
	role: "admin" | "member";
	status: "pending" | "approved" | "rejected";
};

export type TelegramLinkStatus =
	| "pending"
	| "awaiting_confirmation"
	| "confirmed"
	| "approved"
	| "rejected";

export interface TelegramLink {
	id: string;
	email: string;
	telegramUserId: string | null;
	telegramName: string | null;
	telegramUsername: string | null;
	expiresAt?: string;
	status: TelegramLinkStatus;
}

export interface CurrentAccount {
	user: { id: string; name: string };
	access: Access;
	telegram: TelegramLink | null;
	telegramBotUrl?: string | null;
}

export const telegramStatusLabel: Record<TelegramLinkStatus, string> = {
	pending: "Aguardando abertura do bot",
	awaiting_confirmation: "Aguardando sua confirmação",
	confirmed: "Aguardando aprovação",
	approved: "Conectado",
	rejected: "Vínculo recusado",
};

export function telegramIdentity(link: TelegramLink) {
	return link.telegramUsername
		? `@${link.telegramUsername}`
		: link.telegramName;
}

export function isApprovedAdmin(account: CurrentAccount | undefined) {
	return (
		account?.access.role === "admin" && account.access.status === "approved"
	);
}
