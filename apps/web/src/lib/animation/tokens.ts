export const motion = {
	duration: {
		reveal: 0.6,
		headline: 0.9,
		spring: 1.4,
		count: 1.2,
		message: 0.24,
		exit: 0.22,
		replayExit: 0.15,
	},
	ease: {
		entrance: "expo.out",
		// GSAP eases, one per kind of movement on the landing.
		slam: "power4.out",
		overshoot: "back.out(1.8)",
		spring: "elastic.out(1, 0.5)",
		transform: "expo.inOut",
		glide: "sine.inOut",
		settle: "power2.out",
		fade: "power1.inOut",
		exit: "cubic-bezier(0.23, 1, 0.32, 1)",
	},
	// Hero voice demo: play -> transcript -> draft -> Confirmar -> saved row.
	// The draft holds for about 1.1 s so its question can be read before the
	// tap answers it; the whole story is about 2.3 s and runs once (or on replay).
	voice: {
		startDelay: 0.2,
		playback: 0.6,
		transcriptAt: 0.35,
		draftAt: 0.6,
		confirmAt: 1.7,
		savedAt: 1.9,
		rowAt: 2.1,
	},
	travel: {
		rise: 14,
		slam: 64,
		drop: 140,
		message: 8,
	},
	// Seconds between one item and the next.
	stagger: {
		character: 0.022,
		word: 0.07,
		row: 0.07,
		waveformSpread: 0.4,
	},
	scroll: {
		// Seconds a scrubbed animation takes to catch up with the scroll.
		scrub: 1,
		revealStart: "top 85%",
	},
} as const;

export const motionAllowed = "(prefers-reduced-motion: no-preference)";
