type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const requestHeaders = new Headers(request.headers);
		// HTML must receive a fresh nonce, including after a browser reload.
		requestHeaders.delete("If-None-Match");
		requestHeaders.delete("If-Modified-Since");
		const response = await env.ASSETS.fetch(
			new Request(request, { headers: requestHeaders }),
		);
		if (!response.headers.get("Content-Type")?.includes("text/html"))
			return response;

		const nonce = btoa(
			String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
		);
		const headers = new Headers(response.headers);
		headers.set(
			"Content-Security-Policy",
			[
				"default-src 'self'",
				`script-src 'self' 'nonce-${nonce}' https://static.cloudflareinsights.com`,
				"style-src 'self' 'unsafe-inline'",
				"img-src 'self' data: blob:",
				"font-src 'self' data:",
				"connect-src 'self' https://api-fdb.raphaelelias.dev https://cloudflareinsights.com",
				"object-src 'none'",
				"base-uri 'none'",
				"frame-ancestors 'none'",
				"form-action 'self'",
			].join("; "),
		);
		headers.set("Cache-Control", "no-store");
		headers.delete("ETag");
		headers.delete("Last-Modified");
		return new Response(response.body, { status: response.status, headers });
	},
};
