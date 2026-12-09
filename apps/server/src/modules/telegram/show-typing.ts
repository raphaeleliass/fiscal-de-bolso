import type { Context } from "grammy";

// Telegram clears "digitando..." after 5 seconds, so it is sent again a little
// before that while the work is still running.
const typingRefreshMilliseconds = 4_000;

/**
 * Shows "digitando..." in the chat until `work` settles. The indicator is only
 * cosmetic, so a failure to send it never affects the work itself.
 */
export async function showTypingWhile<T>(
	ctx: Context,
	work: () => Promise<T>,
): Promise<T> {
	const sendTyping = () => {
		ctx.replyWithChatAction("typing").catch(() => {});
	};
	sendTyping();
	const typingInterval = setInterval(sendTyping, typingRefreshMilliseconds);
	try {
		return await work();
	} finally {
		clearInterval(typingInterval);
	}
}
