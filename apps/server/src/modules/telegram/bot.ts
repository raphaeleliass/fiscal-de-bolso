import { expense, expenseDraft } from "@fiscal-de-bolso/db/schema/expense";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { Bot, InlineKeyboard, webhookCallback } from "grammy";
import type { Context } from "hono";
import { ENV } from "../../env.server";
import { db } from "../../services";
import {
	getApprovedTelegramOwner,
	receiveTelegramStart,
} from "../access/access.service";
import { classifyExpense, extractVoiceExpense } from "../expenses/gemini";
import { parseExpense } from "../expenses/parse-expense";

const currency = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});
const bot = ENV.TELEGRAM_BOT_TOKEN ? new Bot(ENV.TELEGRAM_BOT_TOKEN) : null;

bot?.command("start", async (ctx) => {
	if (ctx.chat.type !== "private" || !ctx.from) return;
	const token = ctx.match.trim();
	if (!token) {
		await ctx.reply(
			"Para conectar sua conta, abra o link gerado no dashboard do Fiscal de Bolso.",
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
			? "Pedido recebido. Confirme seu Telegram no dashboard e aguarde a aprovação do administrador."
			: "Link inválido ou expirado. Gere outro no dashboard.",
	);
});

bot?.command("help", async (ctx) => {
	if (ctx.chat.type !== "private" || !ctx.from) return;
	const userId = await getApprovedTelegramOwner(String(ctx.from.id));
	await ctx.reply(
		userId
			? "Para registrar uma despesa, envie o valor em reais seguido da descrição. Exemplo: 12,50 Café. Você também pode enviar uma mensagem de voz para revisar antes de salvar."
			: "Abra o dashboard do Fiscal de Bolso para conectar sua conta. O acesso ao bot depende da aprovação do administrador.",
	);
});

bot?.on("message:text", async (ctx) => {
	if (ctx.chat.type !== "private") return;
	const userId = await getApprovedTelegramOwner(String(ctx.from.id));
	if (!userId) {
		await ctx.reply(
			"Conecte seu Telegram pelo Dashboard e aguarde a aprovação.",
		);
		return;
	}
	const entry = parseExpense(ctx.message.text);
	if (!entry) {
		await ctx.reply(
			"Envie o valor em reais seguido da descrição. Exemplo: 12,50 Café.",
		);
		return;
	}
	const category = ENV.GEMINI_API_KEY
		? await classifyExpense(ENV.GEMINI_API_KEY, entry.description).catch(
				(error) => {
					console.error("Falha ao classificar despesa:", error);
					return "Sem categoria";
				},
			)
		: "Sem categoria";
	await db
		.insert(expense)
		.values({
			...entry,
			category: category === "Sem categoria" ? null : category,
			id: `${ctx.me.id}:${ctx.chat.id}:${ctx.message.message_id}`,
			userId,
			recordedAt: new Date(ctx.message.date * 1000),
		})
		.onConflictDoNothing();
	await ctx.reply(
		`Despesa registrada: ${currency.format(entry.amountCents / 100)} · ${entry.description} · ${category}.`,
	);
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
	const maxBytes = 1_000_000;
	if (duration > 60 || (file_size ?? 0) > maxBytes) {
		await ctx.reply("Envie um áudio de até 60 segundos e 1 MB.");
		return;
	}
	const id = `${ctx.me.id}:${ctx.chat.id}:${ctx.message.message_id}`;
	const existingExpense = await db
		.select({ id: expense.id })
		.from(expense)
		.where(eq(expense.id, id))
		.limit(1);
	if (existingExpense.length) return;
	let [draft] = await db
		.select()
		.from(expenseDraft)
		.where(and(eq(expenseDraft.id, id), eq(expenseDraft.userId, userId)))
		.limit(1);
	if (draft && draft.expiresAt <= new Date()) {
		await ctx.reply("Esse lançamento expirou. Envie outro áudio.");
		return;
	}
	if (!draft) {
		await db
			.delete(expenseDraft)
			.where(lte(expenseDraft.expiresAt, new Date()));
		let entry: Awaited<ReturnType<typeof extractVoiceExpense>>;
		try {
			const { file_path } = await ctx.getFile();
			if (!file_path) throw new Error("Arquivo indisponível");
			const audio = await fetch(
				`https://api.telegram.org/file/bot${ENV.TELEGRAM_BOT_TOKEN}/${file_path}`,
				{
					signal: AbortSignal.timeout(4_000),
					redirect: "error",
				},
			);
			if (!audio.ok || Number(audio.headers.get("content-length")) > maxBytes)
				throw new Error("Arquivo indisponível");
			const bytes = Buffer.from(await audio.arrayBuffer());
			if (bytes.length > maxBytes) throw new Error("Arquivo excedeu o limite");
			entry = await extractVoiceExpense(ENV.GEMINI_API_KEY, bytes, "audio/ogg");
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
		[draft] = await db
			.insert(expenseDraft)
			.values({
				...entry,
				id,
				userId,
				recordedAt: new Date(ctx.message.date * 1000),
				expiresAt: new Date(Date.now() + 15 * 60_000),
			})
			.onConflictDoNothing()
			.returning();
		if (!draft) return;
	}
	const keyboard = new InlineKeyboard()
		.text("Confirmar", `expense:save:${id}`)
		.text("Cancelar", `expense:cancel:${id}`);
	await ctx.reply(
		`${currency.format(draft.amountCents / 100)} · ${draft.description} · ${draft.category}
Confirme em até 15 minutos para registrar.`,
		{ reply_markup: keyboard },
	);
});

bot?.callbackQuery(/^expense:(save|cancel):([\d:]+)$/u, async (ctx) => {
	if (ctx.chat?.type !== "private") {
		await ctx.answerCallbackQuery();
		return;
	}
	const userId = await getApprovedTelegramOwner(String(ctx.from.id));
	if (!userId) {
		await ctx.answerCallbackQuery({
			text: "Seu Telegram precisa estar vinculado e aprovado.",
		});
		return;
	}
	const [, action, id] = ctx.match;
	if (!id) {
		await ctx.answerCallbackQuery();
		return;
	}
	let result = "Lançamento expirado ou já resolvido.";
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
		if (saved.rows.length) result = "Despesa registrada no Fiscal de Bolso.";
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
	await ctx.answerCallbackQuery({ text: result });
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
