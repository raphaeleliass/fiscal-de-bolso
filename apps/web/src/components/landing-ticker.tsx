const tickerWords = ["Fale", "Confira", "Confirme"];
// Enough copies to overfill the widest screens while the rows slide.
const tickerCopies = ["a", "b", "c", "d"];

function TickerRow() {
	return (
		<div className="landing-ticker-row">
			{tickerCopies.flatMap((copy) =>
				tickerWords.map((word) => <span key={`${copy}-${word}`}>{word}</span>),
			)}
		</div>
	);
}

/**
 * The bot's three steps at poster size, sliding against each other with the
 * scroll. Decorative: the sections around it already say the same thing.
 */
export function LandingTicker() {
	return (
		<div className="landing-ticker" aria-hidden="true">
			<TickerRow />
			<TickerRow />
		</div>
	);
}
