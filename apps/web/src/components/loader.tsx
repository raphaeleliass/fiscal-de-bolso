import { Loader2 } from "lucide-react";

export default function Loader({ label = "Carregando…" }: { label?: string }) {
	return (
		<div
			role="status"
			className="flex h-full items-center justify-center gap-3 pt-8"
		>
			<Loader2
				aria-hidden="true"
				className="animate-spin motion-reduce:animate-none"
			/>
			<span className="text-muted-foreground text-sm">{label}</span>
		</div>
	);
}
