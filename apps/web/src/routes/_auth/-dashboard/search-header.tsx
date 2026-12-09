// While searching, the list spans every month, so the month, its arrows and
// its total would describe something the list isn't showing. The results
// summary below says "em todos os meses" and carries the count and the sum.
export function SearchHeader() {
	return (
		<header>
			<h1
				aria-live="polite"
				className="font-heading flex min-h-11 items-center text-2xl font-semibold tracking-tight sm:text-3xl"
			>
				Busca
			</h1>
		</header>
	);
}
