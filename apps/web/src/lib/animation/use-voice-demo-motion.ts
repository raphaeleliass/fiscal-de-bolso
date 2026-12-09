import { useCallback, useRef } from "react";
import { gsap, useGSAP } from "./gsap";
import { motion, motionAllowed } from "./tokens";

const reducedMotion = "(prefers-reduced-motion: reduce)";
const replayFadeTargets =
	"[data-voice-transcript], [data-bot-draft], [data-voice-row], [data-voice-caption]";

/**
 * The hero's one authored moment, built on the bot's real flow: the voice
 * note plays, what was said appears, the bot's draft waits long enough to be
 * read, Confirmar is tapped, the message turns into the saved reply and the
 * row lands in the history.
 *
 * The markup's default is the finished state, so the page reads correctly
 * without JavaScript. With reduced motion the same story plays as fades only.
 */
export function useVoiceDemoMotion() {
	const scope = useRef<HTMLElement>(null);
	const timelineRef = useRef<gsap.core.Timeline | null>(null);

	useGSAP(
		() => {
			const media = gsap.matchMedia();
			media.add({ full: motionAllowed, reduced: reducedMotion }, (context) => {
				const { full: isFullMotion } = context.conditions as {
					full: boolean;
				};
				const { voice, ease, duration, travel } = motion;
				const rise = isFullMotion ? travel.rise : 0;
				const settle = isFullMotion ? travel.message : 0;
				const timeline = gsap.timeline({ delay: voice.startDelay });

				// Back to the draft step and an untapped key at the start, so a
				// replay begins from the bot's question again.
				timeline.set("[data-bot-draft]", { attr: { "data-step": "draft" } }, 0);
				timeline.set(
					'[data-bot-key="Confirmar"]',
					{ attr: { "data-pressed": "false" } },
					0,
				);

				// Playback is linear, like a real audio player's progress.
				timeline.fromTo(
					"[data-voice-played]",
					// Tall insets: clipped sideways only, so bars can fall out on scroll.
					{ clipPath: "inset(-200% 100% -3000% 0%)" },
					{
						clipPath: "inset(-200% 0% -3000% 0%)",
						duration: voice.playback,
						ease: "none",
					},
					0,
				);
				timeline.fromTo(
					"[data-voice-transcript]",
					{ opacity: 0 },
					{ opacity: 1, duration: duration.message * 1.5, ease: ease.entrance },
					voice.transcriptAt,
				);
				timeline.fromTo(
					"[data-voice-caption]",
					{ opacity: 0 },
					{ opacity: 1, duration: duration.message * 1.5, ease: ease.entrance },
					voice.draftAt,
				);
				timeline.fromTo(
					"[data-bot-draft]",
					{ opacity: 0, y: rise },
					{
						opacity: 1,
						y: 0,
						duration: duration.message * 1.5,
						ease: ease.entrance,
					},
					voice.draftAt,
				);
				timeline.set("[data-voice-row]", { opacity: 0, y: settle }, 0);
				// The tap; CSS carries the key's colour change.
				timeline.set(
					'[data-bot-key="Confirmar"]',
					{ attr: { "data-pressed": "true" } },
					voice.confirmAt,
				);
				// The bot edits its message and drops the keyboard (CSS transition).
				timeline.set(
					"[data-bot-draft]",
					{ attr: { "data-step": "saved" } },
					voice.savedAt,
				);
				timeline.to(
					"[data-voice-row]",
					{
						opacity: 1,
						y: 0,
						duration: duration.message,
						ease: ease.entrance,
					},
					voice.rowAt,
				);

				timelineRef.current = timeline;
				return () => {
					timelineRef.current = null;
				};
			});
			return () => media.revert();
		},
		{ scope, dependencies: [] },
	);

	const replayExitRef = useRef<gsap.core.Tween | null>(null);

	// A replay first clears the stage with a short fade (faster than the
	// entrances), then plays the story again without the load delay.
	const replay = useCallback(() => {
		const timeline = timelineRef.current;
		const hero = scope.current;
		if (!timeline || !hero) return;
		replayExitRef.current?.kill();
		replayExitRef.current = gsap.to(hero.querySelectorAll(replayFadeTargets), {
			opacity: 0,
			duration: motion.duration.replayExit,
			ease: "power1.out",
			onComplete: () => {
				timeline.restart(false);
			},
		});
	}, []);

	return { scope, replay };
}
