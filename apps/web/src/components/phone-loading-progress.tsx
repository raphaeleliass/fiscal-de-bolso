export function PhoneLoadingProgress({ value }: { value?: number }) {
	const label = "Carregando exemplo…";

	return (
		<div className="grid w-56 max-w-[80%] gap-2">
			<div className="flex justify-between gap-2">
				<span>{label}</span>
				{value !== undefined && (
					<span aria-hidden="true" className="tabular-nums">
						{Math.round(value)}%
					</span>
				)}
			</div>
			<progress
				aria-label={label}
				className="accent-foreground h-2 w-full"
				max={100}
				value={value}
			/>
		</div>
	);
}
