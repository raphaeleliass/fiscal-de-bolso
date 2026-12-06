import { useRef } from "react";
import { gsap, useGSAP } from "./gsap";
import { motion, motionAllowed } from "./tokens";

export function usePublicRouteMotion() {
	const scope = useRef<HTMLElement>(null);

	useGSAP(
		() => {
			const page = scope.current;
			if (!page) return;

			const media = gsap.matchMedia();
			media.add(motionAllowed, () => {
				gsap.from(page, {
					y: motion.travel.rise,
					opacity: 0.65,
					duration: motion.duration.reveal,
					ease: motion.ease.entrance,
					clearProps: "transform,opacity",
				});
			});
			return () => media.revert();
		},
		{ scope, dependencies: [] },
	);

	return scope;
}
