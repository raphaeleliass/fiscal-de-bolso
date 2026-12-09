import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";
import { RiErrorWarningLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import type { Resource } from "@/lib/api";

type LoadStateProps = {
	resource: Pick<Resource<unknown>, "data" | "error" | "loading" | "reload">;
	skeletonRows?: number;
	/** What failed to load, as a sentence: "Não foi possível carregar suas despesas." */
	errorTitle?: string;
};

export function LoadState({
	resource,
	skeletonRows = 1,
	errorTitle,
}: LoadStateProps) {
	if (resource.error) {
		const hasStaleData = resource.data !== undefined;
		return (
			<div
				role="alert"
				className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4"
			>
				<div className="flex items-start gap-2 text-sm">
					<RiErrorWarningLine
						aria-hidden="true"
						className="text-destructive mt-0.5 size-4 shrink-0"
					/>
					<p className="flex flex-col gap-0.5">
						{errorTitle && <span className="font-semibold">{errorTitle}</span>}
						<span className={errorTitle ? "text-muted-foreground" : undefined}>
							{resource.error}
							{hasStaleData && " Os dados exibidos podem estar desatualizados."}
						</span>
					</p>
				</div>
				<Button
					size="lg"
					// With nothing on screen, retrying is the only thing to do.
					variant={hasStaleData ? "outline" : "default"}
					disabled={resource.loading}
					onClick={() => void resource.reload()}
				>
					{resource.loading ? "Tentando…" : "Tentar novamente"}
				</Button>
			</div>
		);
	}
	if (resource.loading && resource.data === undefined)
		return (
			<div role="status" className="flex flex-col gap-2">
				<span className="sr-only">Carregando</span>
				{Array.from({ length: skeletonRows }, (_, rowIndex) => (
					<Skeleton key={rowIndex} className="h-11 w-full" />
				))}
			</div>
		);
	return null;
}
