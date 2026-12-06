export async function requestWaitlist(
	url: string,
	email: string,
	timeoutMs = 15_000,
) {
	const controller = new AbortController();
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		return await Promise.race([
			fetch(url, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email }),
				signal: controller.signal,
			}),
			new Promise<never>((_, reject) => {
				timer = setTimeout(() => {
					// Reject first so an abort rejection cannot hide the timeout reason.
					reject(
						new DOMException("Waitlist request timed out", "TimeoutError"),
					);
					controller.abort();
				}, timeoutMs);
			}),
		]);
	} finally {
		clearTimeout(timer);
	}
}
