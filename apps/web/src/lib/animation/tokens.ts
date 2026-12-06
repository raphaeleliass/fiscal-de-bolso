export const motion = {
	duration: {
		entrance: 0.7,
		reveal: 0.6,
		message: 0.24,
		hover: 0.22,
		exit: 0.22,
	},
	ease: {
		entrance: "expo.out",
		reveal: "power4.out",
		exit: "cubic-bezier(0.23, 1, 0.32, 1)",
	},
	stagger: 0.065,
	sectionStagger: 0.09,
	overlap: 0.42,
	replyDelay: 0.22,
	historyDelay: 0.12,
	// Hero ledger: the whole message -> record -> reply loop should finish in
	// about a second, before most people are done reading the headline.
	ledger: {
		startDelay: 0.15,
		messageInterval: 0.22,
		rowOffset: 0.14,
		botReplyOffset: 0.18,
	},
	travel: {
		line: 108,
		rise: 14,
		message: 8,
		tilt: 2,
		magnet: 5,
	},
	viewport: { section: "clamp(top 85%)", example: "center 65%" },
} as const;

export const motionAllowed = "(prefers-reduced-motion: no-preference)";
export const finePointer = `${motionAllowed} and (hover: hover) and (pointer: fine)`;
