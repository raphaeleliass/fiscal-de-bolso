import { ENV } from "@/env.public";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${ENV.VITE_SERVER_URL}${path}`, {
		...init,
		credentials: "include",
		headers: { "Content-Type": "application/json", ...init?.headers },
	}).catch(() => {
		throw new Error("Sem conexão com o servidor. Tente novamente.");
	});
	const body = await response.json().catch(() => null);
	if (!response.ok || body === null) {
		// 4xx messages are written for people (validation, not found); a 5xx
		// message is the server's own and says nothing useful to them.
		const isServerFault = response.status >= 500;
		throw new Error(
			!isServerFault && typeof body?.error === "string"
				? body.error
				: "O servidor teve um problema e não concluiu a solicitação. Tente de novo em instantes.",
		);
	}
	return body as T;
}
