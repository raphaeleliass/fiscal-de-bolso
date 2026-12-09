import { InlineKeyboard } from "grammy";
import { expenseCategories } from "../expenses/gemini";

const currency = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});

export const draftLifetimeMinutes = 15;

interface DraftSummary {
	amountCents: number;
	description: string;
	category: string;
}

export function formatDraftSummary(draft: DraftSummary) {
	return `${currency.format(draft.amountCents / 100)} · ${draft.description} · ${draft.category}
Confirme em até ${draftLifetimeMinutes} minutos para registrar.`;
}

export function buildDraftKeyboard(draftId: string) {
	return new InlineKeyboard()
		.text("Confirmar", `expense:save:${draftId}`)
		.text("Cancelar", `expense:cancel:${draftId}`)
		.row()
		.text("Alterar categoria", `expense:categories:${draftId}`);
}

// Callback data is capped at 64 bytes by Telegram, so the button carries the
// category's position in the list instead of its name.
export function buildCategoryKeyboard(draftId: string) {
	const keyboard = new InlineKeyboard();
	expenseCategories.forEach((category, categoryIndex) => {
		keyboard.text(category, `expense:category:${categoryIndex}:${draftId}`);
		if (categoryIndex % 2 === 1) keyboard.row();
	});
	return keyboard.row().text("Voltar", `expense:back:${draftId}`);
}

export function findCategoryByIndex(categoryIndex: number) {
	return expenseCategories[categoryIndex] ?? null;
}
