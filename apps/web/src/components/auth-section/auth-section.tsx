import { RiErrorWarningLine } from "@remixicon/react";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef } from "react";
import { usePublicRouteMotion } from "@/lib/animation/use-public-route-motion";
import "./auth-section.css";

/**
 * Shared layout for every auth screen: a section of the site with the
 * title in the left column and the form panel on the right. A new
 * `stateKey` means the screen changed state (sign-in to sign-up, form to
 * confirmation), so the title takes focus and the change is announced.
 */
export function AuthSection({
	stateKey,
	title,
	description,
	fact,
	hasPanel = true,
	footnote,
	children,
}: {
	stateKey: string;
	title: ReactNode;
	description?: ReactNode;
	/** One true fact above the title (an AuthFact), when the state has one. */
	fact?: ReactNode;
	/** False for states with nothing to fill in: no box around lone actions. */
	hasPanel?: boolean;
	/** Shown in a band under the panel content. */
	footnote?: ReactNode;
	children: ReactNode;
}) {
	const motionScope = usePublicRouteMotion();
	const titleRef = useRef<HTMLHeadingElement>(null);
	const isFirstRender = useRef(true);

	// biome-ignore lint/correctness/useExhaustiveDependencies: each new stateKey is a new screen whose title takes focus.
	useEffect(() => {
		if (isFirstRender.current) {
			isFirstRender.current = false;
			return;
		}
		titleRef.current?.focus();
	}, [stateKey]);

	return (
		<main id="conteudo" ref={motionScope} className="auth-page">
			<section className="auth-section" aria-labelledby="auth-title">
				<header className="auth-heading">
					<h1 id="auth-title" ref={titleRef} tabIndex={-1}>
						{title}
					</h1>
					{description && <p>{description}</p>}
				</header>
				{/* After the heading in reading order; the grid draws it on top. */}
				{fact}
				{hasPanel ? (
					<div className="auth-panel">
						<div className="auth-panel-body">{children}</div>
						{footnote && <p className="auth-panel-footnote">{footnote}</p>}
					</div>
				) : (
					<div className="auth-actions">
						{children}
						{footnote && <p className="auth-actions-footnote">{footnote}</p>}
					</div>
				)}
			</section>
		</main>
	);
}

/** A form-level error inside the panel; announced immediately. */
export function AuthError({ children }: { children: ReactNode }) {
	return (
		<p
			role="alert"
			className="border-destructive text-destructive flex items-start gap-2 border px-3 py-2.5 text-sm leading-relaxed"
		>
			<RiErrorWarningLine
				aria-hidden="true"
				className="mt-0.5 size-4 shrink-0"
			/>
			<span>{children}</span>
		</p>
	);
}

/**
 * The way back to sign-in, as a quiet text link under the state's action.
 * With `onClick` it is a button that swaps state in place (the invite
 * screens keep the invite in the URL so "Criar conta" stays one tap away).
 */
export function AuthBackLink({ onClick }: { onClick?: () => void }) {
	if (onClick)
		return (
			<button type="button" onClick={onClick} className="auth-back-link">
				Voltar ao login
			</button>
		);
	return (
		<Link to="/login" className="auth-back-link">
			Voltar ao login
		</Link>
	);
}
