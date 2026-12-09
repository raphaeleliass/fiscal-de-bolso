/**
 * Hides most of an e-mail so an invite link can say which address it was
 * sent to without exposing the whole address: "raphael@gmail.com" becomes
 * "r•••@gmail.com".
 */
export function maskEmail(email: string) {
	const separatorIndex = email.lastIndexOf("@");
	if (separatorIndex < 1) return "•••";
	const firstCharacter = email.slice(0, 1);
	const domain = email.slice(separatorIndex + 1);
	return `${firstCharacter}•••@${domain}`;
}
