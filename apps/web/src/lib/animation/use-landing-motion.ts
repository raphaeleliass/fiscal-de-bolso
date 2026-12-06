import { useRef } from "react";
import { gsap, useGSAP } from "./gsap";
import { finePointer, motion } from "./tokens";

const { duration, ease, travel } = motion;

export function useLandingMotion() {
	const scope = useRef<HTMLElement>(null);

	useGSAP(
		() => {
			const landing = scope.current;
			if (!landing) return;

			const media = gsap.matchMedia();

			media.add(
				finePointer,
				() => {
					const listeners = Array.from(
						landing.querySelectorAll<HTMLAnchorElement>(".landing-actions a"),
						(link) => {
							const label = link.querySelector<HTMLElement>(
								".landing-action-label",
							);
							if (!label) return null;
							const options = { duration: duration.hover, ease: ease.reveal };
							const x = gsap.quickTo(label, "x", options);
							const y = gsap.quickTo(label, "y", options);

							const move = (event: PointerEvent) => {
								if (event.pointerType !== "mouse") return;
								const rect = link.getBoundingClientRect();
								x(
									(((event.clientX - rect.left) / rect.width) * 2 - 1) *
										travel.magnet,
								);
								y(
									(((event.clientY - rect.top) / rect.height) * 2 - 1) *
										travel.magnet,
								);
							};
							const reset = () => {
								x(0);
								y(0);
							};

							link.addEventListener("pointermove", move);
							link.addEventListener("pointerleave", reset);
							link.addEventListener("pointercancel", reset);
							return () => {
								link.removeEventListener("pointermove", move);
								link.removeEventListener("pointerleave", reset);
								link.removeEventListener("pointercancel", reset);
							};
						},
					);
					return () => {
						for (const remove of listeners) remove?.();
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
