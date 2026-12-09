import { RiLockLine } from "@remixicon/react";
import type { CSSProperties } from "react";
import { AuthFact } from "./auth-fact";

// A total's shape without its size: three digits, the comma, two cents.
// No thousands group, so the mask doesn't suggest how big the total is.
const hiddenFigurePattern = "000,00";

function formatCurrentMonth() {
	return new Intl.DateTimeFormat("pt-BR", {
		month: "long",
		year: "numeric",
	}).format(new Date());
}

function HiddenFigure() {
	let digitIndex = 0;
	return Array.from(hiddenFigurePattern, (character, position) => {
		if (character !== "0")
			return (
				<span key={position} className="masked-total-separator">
					{character}
				</span>
			);
		const style = { "--digit-index": digitIndex++ } as CSSProperties;
		return <span key={position} className="masked-total-digit" style={style} />;
	});
}

/**
 * The figure the dashboard opens with, this month's total, shown at display
 * scale and masked until the person signs in. While the sign-in request
 * runs, the blocks pulse in sequence (CSS, keyed to the disabled submit
 * button).
 */
export function MaskedMonthTotal() {
	return (
		<AuthFact
			isValueDecorative
			value={
				<>
					<span className="masked-total-currency">R$</span>
					<span className="masked-total-digits">
						<HiddenFigure />
					</span>
				</>
			}
			caption={`Total de ${formatCurrentMonth()}`}
			captionEnd={
				<>
					<RiLockLine aria-hidden="true" className="size-3.5" />
					oculto até você entrar
				</>
			}
		/>
	);
}
