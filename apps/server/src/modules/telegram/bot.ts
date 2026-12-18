import { expense, expenseDraft } from "@fiscal-de-bolso/db/schema/expense";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { Bot, type Context as BotContext, webhookCallback } from "grammy";
import type { Context } from "hono";
import { ENV } from "../../env.server";
import { db } from "../../services";
import {
	getApprovedTelegramOwner,
	receiveTelegramStart,
} from "../access/access.service";
import { classifyExpense, extractVoiceExpense } from "../expenses/gemini";
import { parseExpense } from "../expenses/parse-expense";
import {
	buildCategoryKeyboard,
	buildDraftKeyboard,
	draftLifetimeMinutes,
	findCategoryByIndex,
	formatDraftSummary,
} from "./expense-draft-message";
import { showTypingWhile } from "./show-typing";

// Gemini bills audio by length, and one expense fits in a few seconds of
// speech, so longer notes are refused before being downloaded.
const maxVoiceSeconds = 10;
// Telegram voice notes are Opus at ~32 kbps (~40 KB for 10 s); this leaves room
// for higher bitrates without accepting arbitrary files.
const maxVoiceBytes = 200_000;

type ExpenseDraft = typeof expenseDraft.$inferSelect;
type NewDraftEntry = Pick<
	ExpenseDraft,
	"amountCents" | "description" | "category"
>;

export const bot = ENV.TELEGRAM_BOT_TOKEN
	? new Bot(ENV.TELEGRAM_BOT_TOKEN)
	: null;

bot?.command("start", async (ctx) => {
	if (ctx.chat.type !== "private" || !ctx.from) return;
	const token = ctx.match.trim();
	if (!token) {
		await ctx.reply(
			"Para conectar sua conta, abra o link gerado no painel do Fiscal de Bolso.",
		);
		return;
	}
	const linked = await receiveTelegramStart(
		token,
		String(ctx.from.id),
		String(ctx.chat.id),
		[ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(" "),
		ctx.from.username,
	);
	await ctx.reply(
		linked
			? "Pedido recebido. Confirme seu Telegram no painel e aguarde a aprovação do administrador."
			: "Link inválido ou expirado. Gere outro no painel.",
	);
});

bot?.command("help", async (ctx) => {
	if (ctx.chat.type !== "private" || !ctx.from) return;
	const userId = await getApprovedTelegramOwner(String(ctx.from.id));
	await ctx.reply(
		userId
			? `Para registrar uma despesa, envie o valor em reais seguido da descrição. Exemplo: 12,50 Café. Você também pode enviar uma mensagem de voz de até ${maxVoiceSeconds} segundos. Antes de salvar, você pode confirmar, cancelar ou alterar a categoria.`
			: "Abra o painel do Fiscal de Bolso para conectar sua conta. O acesso ao bot depende da aprovação do administrador.",
	);
});

/**
 * Telegram redelivers updates when the webhook is slow, so a message that
 * already became an expense or a draft is not processed again.
 */
async function findExistingDraft(draftId: string, userId: string) {
	const existingExpense = await db
		.select({ id: expense.id })
		.from(expense)
		.where(and(eq(expense.id, draftId), eq(expense.userId, userId)))
		.limit(1);
	if (existingExpense.length) return { isAlreadySaved: true, draft: null };
	const [draft] = await db
		.select()
		.from(expenseDraft)
		.where(and(eq(expenseDraft.id, draftId), eq(expenseDraft.userId, userId)))
		.limit(1);
	return { isAlreadySaved: false, draft: draft ?? null };
}

async function createDraft(
	draftId: string,
	userId: string,
	entry: NewDraftEntry,
	recordedAt: Date,
) {
	await db.delete(expenseDraft).where(lte(expenseDraft.expiresAt, new Date()));
	const [draft] = await db
		.insert(expenseDraft)
		.values({
			...entry,
			id: draftId,
			userId,
			recordedAt,
			expiresAt: new Date(Date.now() + draftLifetimeMinutes * 60_000),
		})
		.onConflictDoNothing()
		.returning();
	return draft ?? null;
}

async function replyWithDraft(ctx: BotContext, draft: ExpenseDraft) {
	await ctx.reply(formatDraftSummary(draft), {
		reply_markup: buildDraftKeyboard(draft.id),
	});
}

bot?.on("message:text", async (ctx) => {
	if (ctx.chat.type !== "private") return;
	const userId = await getApprovedTelegramOwner(String(ctx.from.id));
	if (!userId) {
		await ctx.reply("Conecte seu Telegram pelo painel e aguarde a aprovação.");
		return;
	}
	const entry = parseExpense(ctx.message.text);
	if (!entry) {
		await ctx.reply(
			"Envie o valor em reais seguido da descrição. Exemplo: 12,50 Café.",
		);
		return;
	}
	const draftId = `${ctx.me.id}:${ctx.chat.id}:${ctx.message.message_id}`;
	const existing = await findExistingDraft(draftId, userId);
	if (existing.isAlreadySaved) return;
	let draft = existing.draft;
	if (draft && draft.expiresAt <= new Date()) {
		await ctx.reply("Esse lançamento expirou. Envie outra mensagem.");
		return;
	}
	if (!draft) {
		const geminiKey = ENV.GEMINI_API_KEY;
		const category = geminiKey
			? await showTypingWhile(ctx, () =>
					classifyExpense(geminiKey, entry.description),
				).catch((error) => {
					console.error("Falha ao classificar despesa:", error);
					return "Sem categoria";
				})
			: "Sem categoria";
		draft = await createDraft(
			draftId,
			userId,
			{ ...entry, category },
			new Date(ctx.message.date * 1000),
		);
		if (!draft) return;
	}
	await replyWithDraft(ctx, draft);
});

bot?.on("message:voice", async (ctx) => {
	if (ctx.chat.type !== "private") return;
	const userId = await getApprovedTelegramOwner(String(ctx.from.id));
	if (!userId) {
		await ctx.reply("Conecte seu Telegram pelo painel e aguarde a aprovação.");
		return;
	}
	if (!ENV.GEMINI_API_KEY || !ENV.TELEGRAM_BOT_TOKEN) {
		await ctx.reply(
			"O registro por voz está indisponível. Envie o valor e a descrição por texto.",
		);
		return;
	}

	const { duration, file_size } = ctx.message.voice;
	if (duration > maxVoiceSeconds || (file_size ?? 0) > maxVoiceBytes) {
		await ctx.reply(
			`Envie um áudio de até ${maxVoiceSeconds} segundos, ou escreva a despesa por texto. Exemplo: 12,50 Café.`,
		);
		return;
	}
	const draftId = `${ctx.me.id}:${ctx.chat.id}:${ctx.message.message_id}`;
	const existing = await findExistingDraft(draftId, userId);
	if (existing.isAlreadySaved) return;
	let draft = existing.draft;
	if (draft && draft.expiresAt <= new Date()) {
		await ctx.reply("Esse lançamento expirou. Envie outro áudio.");
		return;
	}
	if (!draft) {
		const geminiKey = ENV.GEMINI_API_KEY;
		let entry: Awaited<ReturnType<typeof extractVoiceExpense>>;
		try {
			// Downloading and reading the audio is the slowest step, so the person sees
			// "digitando..." for all of it.
			entry = await showTypingWhile(ctx, async () => {
				const { file_path } = await ctx.getFile();
				if (!file_path) throw new Error("Arquivo indisponível");
				const audio = await fetch(
					`https://api.telegram.org/file/bot${ENV.TELEGRAM_BOT_TOKEN}/${file_path}`,
					{
						signal: AbortSignal.timeout(4_000),
						redirect: "error",
					},
				);
				if (
					!audio.ok ||
					Number(audio.headers.get("content-length")) > maxVoiceBytes
				)
					throw new Error("Arquivo indisponível");
				const bytes = Buffer.from(await audio.arrayBuffer());
				if (bytes.length > maxVoiceBytes)
					throw new Error("Arquivo excedeu o limite");
				return extractVoiceExpense(geminiKey, bytes, "audio/ogg");
			});
		} catch (error) {
			// The reply stays generic; the log says which step failed.
			console.error("Falha ao processar áudio do Telegram:", error);
			await ctx.reply(
				"Não consegui processar o áudio. Tente novamente ou envie a despesa por texto.",
			);
			return;
		}
		if (!entry) {
			await ctx.reply(
				"Não encontrei uma única despesa com valor claro. Diga o valor em reais e a descrição, uma despesa por áudio.",
			);
			return;
		}
		draft = await createDraft(
			draftId,
			userId,
			entry,
			new Date(ctx.message.date * 1000),
		);
		if (!draft) return;
	}
	await replyWithDraft(ctx, draft);
});

/** Returns the approved owner of a button press, answering the press otherwise. */
async function getCallbackUserId(ctx: BotContext) {
	if (ctx.chat?.type !== "private" || !ctx.from) {
		await ctx.answerCallbackQuery();
		return null;
	}
	const userId = await getApprovedTelegramOwner(String(ctx.from.id));
	if (!userId)
		await ctx.answerCallbackQuery({
			text: "Seu Telegram precisa estar vinculado e aprovado.",
		});
	return userId;
}

const expiredDraftMessage = "Lançamento expirado ou já resolvido.";
const savedExpenseMessage = "Despesa registrada no Fiscal de Bolso.";

bot?.callbackQuery(/^expense:(categories|back):([\d:]+)$/u, async (ctx) => {
	const userId = await getCallbackUserId(ctx);
	if (!userId) return;
	const [, action, id] = ctx.match;
	if (!id) {
		await ctx.answerCallbackQuery();
		return;
	}
	await ctx.answerCallbackQuery();
	await ctx
		.editMessageReplyMarkup({
			reply_markup:
				action === "categories"
					? buildCategoryKeyboard(id)
					: buildDraftKeyboard(id),
		})
		.catch(() => {});
});

bot?.callbackQuery(/^expense:category:(\d+):([\d:]+)$/u, async (ctx) => {
	const userId = await getCallbackUserId(ctx);
	if (!userId) return;
	const [, categoryIndex, id] = ctx.match;
	const category = findCategoryByIndex(Number(categoryIndex));
	if (!id || !category) {
		await ctx.answerCallbackQuery();
		return;
	}
	const [draft] = await db
		.update(expenseDraft)
		.set({ category })
		.where(
			and(
				eq(expenseDraft.id, id),
				eq(expenseDraft.userId, userId),
				gt(expenseDraft.expiresAt, new Date()),
			),
		)
		.returning();
	if (!draft) {
		await ctx.answerCallbackQuery({ text: expiredDraftMessage });
		await ctx.editMessageText(expiredDraftMessage).catch(() => {});
		return;
	}
	await ctx.answerCallbackQuery({ text: `Categoria: ${category}` });
	await ctx
		.editMessageText(formatDraftSummary(draft), {
			reply_markup: buildDraftKeyboard(draft.id),
		})
		.catch(() => {});
});

bot?.callbackQuery(/^expense:(save|cancel):([\d:]+)$/u, async (ctx) => {
	const userId = await getCallbackUserId(ctx);
	if (!userId) return;
	const [, action, id] = ctx.match;
	if (!id) {
		await ctx.answerCallbackQuery();
		return;
	}
	let result = expiredDraftMessage;
	if (action === "save") {
		// Consumir o rascunho e gravar a despesa na mesma instrução torna o botão idempotente.
		const saved = await db.execute(sql`
			WITH draft AS (
				DELETE FROM ${expenseDraft}
				WHERE id = ${id} AND user_id = ${userId} AND expires_at > now()
				RETURNING id, user_id, description, category, amount_cents, recorded_at
			)
			INSERT INTO ${expense} (id, user_id, description, category, amount_cents, recorded_at)
			SELECT id, user_id, description, NULLIF(category, 'Sem categoria'), amount_cents, recorded_at
			FROM draft
			ON CONFLICT (id) DO NOTHING
			RETURNING id
		`);
		if (saved.rows.length) result = savedExpenseMessage;
	} else {
		const cancelled = await db
			.delete(expenseDraft)
			.where(
				and(
					eq(expenseDraft.id, id),
					eq(expenseDraft.userId, userId),
					gt(expenseDraft.expiresAt, new Date()),
				),
			)
			.returning({ id: expenseDraft.id });
		if (cancelled.length) result = "Lançamento cancelado.";
	}
	// A second press, or Telegram resending the first, finds no draft because
	// the expense is already saved; saying it expired would invite a duplicate.
	if (
		result === expiredDraftMessage &&
		(await findExistingDraft(id, userId)).isAlreadySaved
	)
		result = savedExpenseMessage;
	// The work is done; failing here would only make Telegram resend the press.
	await ctx.answerCallbackQuery({ text: result }).catch(() => {});
	await ctx.editMessageText(result).catch(() => {});
});

const webhook =
	bot && ENV.TELEGRAM_WEBHOOK_SECRET
		? webhookCallback(bot, "hono", {
				secretToken: ENV.TELEGRAM_WEBHOOK_SECRET,
				timeoutMilliseconds: 20_000,
			})
		: null;

export async function handleTelegramWebhook(c: Context) {
	if (!webhook) return c.json({ error: "Bot não configurado" }, 503);
	return webhook(c);
}
