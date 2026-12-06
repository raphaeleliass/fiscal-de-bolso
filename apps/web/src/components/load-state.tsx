import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";
import { Button } from "@/components/ui/button";
import type { Resource } from "@/lib/api";

type LoadStateProps = {
	resource: Pick<Resource<unknown>, "data" | "error" | "loading" | "reload">;
	skeletonRows?: number;
};

export function LoadState({ resource, skeletonRows = 1 }: LoadStateProps) {
	if (resource.error)
		return (
			<div className="flex flex-wrap items-center gap-3">
				<p role="status" className="text-sm">
					{resource.error}{" "}
					{resource.data !== undefined &&
						"Os dados exibidos podem estar desatualizados."}
				</p>
				<Button
					size="lg"
					variant="outline"
					onClick={() => void resource.reload()}
				>
					Tentar novamente
				</Button>
			</div>
		);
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
