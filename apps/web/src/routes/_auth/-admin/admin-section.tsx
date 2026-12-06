import type { ReactNode } from "react";

type AdminSectionProps = {
	id: string;
	title: string;
	summary?: ReactNode;
	children: ReactNode;
};

// Same ledger-entry split as the landing: heading on the left, rows on the
// right on wide screens; stacked on phones.
export function AdminSection({
	id,
	title,
	summary,
	children,
}: AdminSectionProps) {
	return (
		<section
			aria-labelledby={id}
			className="border-border flex flex-col gap-4 border-t pt-6 lg:grid lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:gap-10"
		>
			<header className="flex flex-col gap-1">
				<h2 id={id} className="font-heading text-lg font-semibold">
					{title}
				</h2>
				{summary && <p className="text-muted-foreground text-sm">{summary}</p>}
			</header>
			<div className="flex min-w-0 flex-col gap-3">{children}</div>
		</section>
	);
}
