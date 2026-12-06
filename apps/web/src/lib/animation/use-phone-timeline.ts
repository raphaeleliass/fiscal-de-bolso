import { type RefObject, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "./gsap";
import { motionAllowed } from "./tokens";

export const phoneMotion = {
	scrollScreens: 4.5,
	scrub: 0.45,
	macro: {
		distance: 0.43,
		travel: 0.022,
		x: -0.11,
		y: 0.45,
		entryY: 1.28,
		pitch: -0.14,
		yaw: Math.PI - 0.52,
		roll: -0.11,
	},
	entryEnd: 0.13,
	macroEnd: 0.25,
	revealEnd: 0.65,
	powerOn: 0.68,
	conversation: 0.8,
	messageTimes: [0.8, 0.85, 0.897, 0.942],
	messageDuration: 0.025,
	overshoot: 1.035,
	settleEase: "sine.inOut",
	dollyEase: "power2.inOut",
	fov: 35,
	portraitHeight: 0.79,
	portraitWidth: 0.74,
	floatAngle: Math.PI / 120,
} as const;

const resting = {
	distance: 1,
	x: 0,
	y: 0,
	pitch: 0,
	yaw: 0,
	roll: 0,
	display: 1,
	chat: 1,
	drift: 0,
};

export function usePhoneTimeline(
	track: RefObject<HTMLDivElement | null>,
	invalidate: () => void,
	onComplete: () => void,
) {
	const shot = useRef({ ...resting });
	const completed = useRef(false);
	useGSAP(
		() => {
			const section = track.current;
			if (!section) return;
			const media = gsap.matchMedia();
			let collapseFrame = 0;
			media.add(
				{
					animated: motionAllowed,
					reduced: "(prefers-reduced-motion: reduce)",
				},
				({ conditions }) => {
					const state = shot.current;
					Object.assign(state, resting);
					if (completed.current || !conditions?.animated) {
						invalidate();
						return;
					}
					const { macro, macroEnd, revealEnd, powerOn, conversation } =
						phoneMotion;
					const { entryY, travel, ...initialShot } = macro;
					Object.assign(state, initialShot, { y: entryY, display: 0, chat: 0 });
					gsap
						.timeline({
							onUpdate: invalidate,
							scrollTrigger: {
								trigger: section,
								start: "top top",
								end: () =>
									`bottom ${section.firstElementChild?.clientHeight ?? 0}px`,
								scrub: phoneMotion.scrub,
								once: true,
								onUpdate: (trigger) => {
									if (trigger.progress < 1 || completed.current) return;
									completed.current = true;
									trigger.animation?.totalProgress(1);
									invalidate();
									collapseFrame = requestAnimationFrame(() => {
										onComplete();
										ScrollTrigger.refresh(true);
									});
								},
								refreshPriority: 1,
							},
						})
						.to(
							state,
							{
								y: macro.y,
								duration: phoneMotion.entryEnd,
								ease: "power2.out",
							},
							0,
						)
						.to(
							state,
							{
								yaw: macro.yaw - 0.13,
								y: 0.43,
								distance: macro.distance + travel,
								duration: macroEnd - phoneMotion.entryEnd,
								ease: "sine.inOut",
							},
							phoneMotion.entryEnd,
						)
						.to(
							state,
							{
								distance: phoneMotion.overshoot,
								x: 0,
								y: 0,
								pitch: 0.025,
								yaw: -0.045,
								roll: 0.022,
								duration: revealEnd - macroEnd - 0.065,
								ease: phoneMotion.dollyEase,
							},
							macroEnd,
						)
						.to(
							state,
							{
								distance: 1,
								pitch: 0,
								yaw: 0,
								roll: 0,
								duration: 0.065,
								ease: phoneMotion.settleEase,
							},
							revealEnd - 0.065,
						)
						.to(
							state,
							{ display: 1, duration: 0.085, ease: "power2.out" },
							powerOn,
						)
						.to(
							state,
							{ chat: 1, duration: 1 - conversation, ease: "none" },
							conversation,
						)
						.to(
							state,
							{ drift: Math.PI * 1.5, duration: 0.034, ease: "sine.inOut" },
							0.966,
						);
					invalidate();
					ScrollTrigger.refresh(true);
				},
				section,
			);
			return () => {
				cancelAnimationFrame(collapseFrame);
				media.revert();
			};
		},
		{ scope: track },
	);
	return shot;
}
