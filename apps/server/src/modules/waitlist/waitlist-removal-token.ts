// Stateless, signed removal links: the waitlist table only stores the email,
// so an HMAC over (email, expiry) proves the link came from us without a new
// table or migration. The purpose prefix keeps these signatures from being
// valid for any other use of the same secret.
const signaturePurpose = "waitlist-removal";
export const removalLinkLifetimeMs = 24 * 60 * 60 * 1000;

const textEncoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer) {
	return Buffer.from(bytes).toString("base64url");
}

function importSigningKey(secret: string) {
	return crypto.subtle.importKey(
		"raw",
		textEncoder.encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign", "verify"],
	);
}

function signedPayload(email: string, expiresAt: number) {
	return textEncoder.encode(`${signaturePurpose}\n${email}\n${expiresAt}`);
}

export async function createRemovalSignature(
	secret: string,
	email: string,
	expiresAt: number,
) {
	const key = await importSigningKey(secret);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		signedPayload(email, expiresAt),
	);
	return toBase64Url(signature);
}

export async function isValidRemovalSignature(
	secret: string,
	email: string,
	expiresAt: number,
	signature: string,
	now = Date.now(),
) {
	if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
	const key = await importSigningKey(secret);
	// subtle.verify compares in constant time, unlike a string equality check.
	return crypto.subtle.verify(
		"HMAC",
		key,
		Buffer.from(signature, "base64url"),
		signedPayload(email, expiresAt),
	);
}
