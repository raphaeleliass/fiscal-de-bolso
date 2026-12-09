import type { ReactNode } from "react";

/**
 * The one true fact a state can show above its title, at display scale:
 * the masked month total on sign-in, the invited address on sign-up, the
 * address a reset link went to. A hairline caption row says what it is.
 */
export function AuthFact({
	value,
	caption,
	captionEnd,
	isValueDecorative = false,
	variant = "figure",
}: {
	value: ReactNode;
	caption: ReactNode;
	/** Right side of the caption row (wraps under it on phones). */
	captionEnd?: ReactNode;
	/** The caption alone carries the meaning; screen readers skip the value. */
	isValueDecorative?: boolean;
	/** "figure" for the masked total; "text" for an address. */
	variant?: "figure" | "text";
}) {
	return (
		<figure className="auth-fact">
			<p
				className={variant === "figure" ? "auth-fact-figure" : "auth-fact-text"}
				aria-hidden={isValueDecorative || undefined}
			>
				{value}
			</p>
			<figcaption className="auth-fact-caption">
				<span>{caption}</span>
				{captionEnd && (
					<span className="auth-fact-caption-end">{captionEnd}</span>
				)}
			</figcaption>
		</figure>
	);
}
