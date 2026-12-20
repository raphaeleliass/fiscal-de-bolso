import { waitUntil } from "@vercel/functions";

/**
 * Finishes work after the response is sent. Vercel would otherwise freeze the
 * function mid-request; outside Vercel `waitUntil` does nothing and the
 * promise simply runs.
 */
export function runInBackground(work: Promise<unknown>) {
	waitUntil(
		work.catch((error) =>
			console.error(
				"Tarefa em segundo plano falhou",
				error instanceof Error ? error.name : "Erro desconhecido",
			),
		),
	);
}
