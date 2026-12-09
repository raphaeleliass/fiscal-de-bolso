import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";
import { RiErrorWarningLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";

type LoadStateProps = {
	/** A TanStack Query result, or anything shaped like one. */
	query: {
		data: unknown;
		error: Error | null;
		isFetching: boolean;
		refetch: () => unknown;
	};
	skeletonRows?: number;
	/** What failed to load, as a sentence: "Não foi possível carregar suas despesas." */
	errorTitle?: string;
};

export function LoadState({
	query,
	skeletonRows = 1,
	errorTitle,
}: LoadStateProps) {
	if (query.error) {
		const hasStaleData = query.data !== undefined;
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
							{query.error.message}
							{hasStaleData && " Os dados exibidos podem estar desatualizados."}
						</span>
					</p>
				</div>
				<Button
					size="lg"
					// With nothing on screen, retrying is the only thing to do.
					variant={hasStaleData ? "outline" : "default"}
					disabled={query.isFetching}
					onClick={() => void query.refetch()}
				>
					{query.isFetching ? "Tentando…" : "Tentar novamente"}
				</Button>
			</div>
		);
	}
	if (query.isFetching && query.data === undefined)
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
