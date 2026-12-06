export interface Member {
	id: string;
	name: string;
	email: string;
	role: string;
	status: "pending" | "approved" | "rejected";
}

export interface WaitlistEntry {
	email: string;
	createdAt: string;
}

export const accessStatusLabel: Record<Member["status"], string> = {
	pending: "Aguardando aprovação",
	approved: "Aprovado",
	rejected: "Recusado",
};

export const shortDate = new Intl.DateTimeFormat("pt-BR", {
	dateStyle: "medium",
});
