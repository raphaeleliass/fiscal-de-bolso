// Every page gives its <main> the id "conteudo". Following the fragment moves
// the browser's keyboard starting point there, so the next Tab lands in the page.
export function SkipLink() {
	return (
		<a
			href="#conteudo"
			className="bg-background text-foreground outline-foreground fixed top-2 left-2 z-50 -translate-y-[200%] px-4 py-3 text-sm font-medium outline-2 outline-solid focus:translate-y-0"
		>
			Pular para o conteúdo
		</a>
	);
}
