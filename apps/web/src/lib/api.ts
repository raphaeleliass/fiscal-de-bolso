import { ENV } from "@/env.public";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
	const headers = new Headers(init?.headers);
	if (init?.body != null && !headers.has("Content-Type"))
		headers.set("Content-Type", "application/json");
	const response = await fetch(`${ENV.VITE_SERVER_URL}${path}`, {
		...init,
		credentials: "include",
		headers,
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

// Fetch bounded pages while preserving the complete ledger and admin lists.
export async function apiList<T>(
	path: string,
	signal?: AbortSignal,
): Promise<T[]> {
	const pageSize = 250;
	const rows: T[] = [];
	for (let offset = 0; ; offset += pageSize) {
		const page = await api<T[]>(`${path}?offset=${offset}`, { signal });
		rows.push(...page);
		if (page.length < pageSize) return rows;
	}
}
