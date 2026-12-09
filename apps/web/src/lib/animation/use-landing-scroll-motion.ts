import { useRef } from "react";
import { gsap, useGSAP } from "./gsap";
import { ScrollTrigger } from "./gsap-scroll";
import {
	animateAccessSteps,
	animateHero,
	animateQuestions,
	animateStatement,
	animateTextDemo,
	animateTicker,
	animateWebPreview,
} from "./landing-scenes";
import { motionAllowed } from "./tokens";

/**
 * The waitlist forms change height (errors, confirmation), which moves every
 * section below them, so trigger positions are measured again.
 */
function refreshWhenHeightChanges(landing: HTMLElement) {
	const refresh = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause();
	let measuredHeight = landing.offsetHeight;
	const observer = new ResizeObserver(() => {
		if (landing.offsetHeight === measuredHeight) return;
		measuredHeight = landing.offsetHeight;
		refresh.restart(true);
	});
	observer.observe(landing);
	return () => observer.disconnect();
}

/**
 * Everything on the landing that moves besides the hero's voice demo.
 * Nothing runs with reduced motion: the markup is already the final state.
 */
export function useLandingScrollMotion() {
	const scope = useRef<HTMLElement>(null);

	useGSAP(
		() => {
			const landing = scope.current;
			if (!landing) return;

			const media = gsap.matchMedia();
			media.add(
				{
					isMotionAllowed: motionAllowed,
					// Room to hold a two-column section still on screen.
					isWide: "(min-width: 64rem) and (min-height: 40rem)",
					// Room for the full-screen statement.
					isTall: "(min-height: 34rem)",
				},
				(context) => {
					const { isMotionAllowed, isWide, isTall } = context.conditions as {
						isMotionAllowed: boolean;
						isWide: boolean;
						isTall: boolean;
					};
					if (!isMotionAllowed) return;

					// In page order: each pin pushes down the triggers after it.
					animateHero();
					animateTicker();
					animateTextDemo(isWide);
					const restoreTotal = animateWebPreview();
					const removeWall = animateStatement(isTall);
					animateAccessSteps();
					animateQuestions();
					const stopObserving = refreshWhenHeightChanges(landing);

					return () => {
						restoreTotal?.();
						removeWall?.();
						stopObserving();
					};
				},
				landing,
			);
			return () => media.revert();
		},
		{ scope, dependencies: [] },
	);

	return scope;
}
