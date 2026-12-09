import { formatReais } from "@/components/landing-bot-draft";
import { gsap } from "./gsap";
import { SplitText } from "./gsap-scroll";
import { motion } from "./tokens";

const { duration, ease, travel, stagger, scroll } = motion;

/** The shared entrance: a group flies in from the side or from below. */
function slamFrom(vars: gsap.TweenVars): gsap.TweenVars {
	return {
		opacity: 0,
		duration: duration.reveal,
		ease: ease.entrance,
		stagger: stagger.row,
		clearProps: "transform,opacity",
		...vars,
	};
}

/** The hairline is drawn, the title's words rise out of it, the text follows. */
function animateSectionOpening(sectionSelector: string) {
	const section = document.querySelector<HTMLElement>(sectionSelector);
	const title = section?.querySelector<HTMLElement>("h2");
	if (!section || !title) return;

	gsap.from(section, {
		"--rule-scale": 0,
		ease: ease.transform,
		scrollTrigger: {
			trigger: section,
			start: "top bottom",
			end: "top 45%",
			scrub: scroll.scrub,
		},
	});

	const split = SplitText.create(title, { type: "words", mask: "words" });
	gsap.from(split.words, {
		yPercent: 120,
		duration: duration.headline,
		ease: ease.entrance,
		stagger: stagger.word,
		scrollTrigger: { trigger: title, start: scroll.revealStart },
		// Back to plain text, so nothing stays clipped by the masks.
		onComplete: () => split.revert(),
	});
	const intro = section.querySelector(".landing-section-heading > p");
	if (!intro) return;
	gsap.from(
		intro,
		slamFrom({
			y: travel.slam,
			scrollTrigger: { trigger: title, start: scroll.revealStart },
		}),
	);
}

/** The headline is set character by character; the waveform springs open. */
function animateHeroIntro() {
	const split = SplitText.create("#hero-title", {
		type: "lines,words,chars",
		mask: "lines",
	});
	gsap.from(split.chars, {
		yPercent: 120,
		duration: duration.headline,
		ease: ease.entrance,
		stagger: stagger.character,
		onComplete: () => split.revert(),
	});

	for (const copy of gsap.utils.toArray<HTMLElement>(".voice-wave-bars")) {
		gsap.from(copy.children, {
			scaleY: 0,
			duration: duration.spring,
			ease: ease.spring,
			stagger: { amount: stagger.waveformSpread, from: "center" },
		});
	}
}

/** Scrolling away drops the waveform down the page, bar by bar. */
function animateWaveformFall() {
	const timeline = gsap.timeline({
		scrollTrigger: {
			trigger: ".landing-hero",
			start: "top top",
			end: "bottom 30%",
			scrub: scroll.scrub,
		},
	});
	// The played and unplayed copies overlap, so a bar falls the same distance
	// in both; hence an irregular but fixed pattern instead of random().
	for (const copy of gsap.utils.toArray<HTMLElement>(".voice-wave-bars")) {
		timeline.to(
			copy.children,
			{
				y: (barIndex: number) =>
					window.innerHeight * (0.5 + ((barIndex * 37) % 64) / 64),
				scaleY: (barIndex: number) => 1 + ((barIndex * 23) % 5) * 0.6,
				// Fast first, so the bars outrun the scroll and stay in view.
				ease: ease.settle,
				duration: 1,
			},
			0,
		);
		// The bright copy goes first: only muted bars fall behind the text.
		const isPlayed = copy.closest("[data-voice-played]") !== null;
		timeline.to(
			copy,
			{ opacity: 0, ease: ease.fade, duration: isPlayed ? 0.15 : 0.4 },
			isPlayed ? 0 : 0.6,
		);
	}
}

export function animateHero() {
	animateHeroIntro();
	animateWaveformFall();
}

/** Two rows of poster type pull against each other. */
export function animateTicker() {
	const [firstRow, secondRow] = gsap.utils.toArray<HTMLElement>(
		".landing-ticker-row",
	);
	if (!firstRow || !secondRow) return;
	gsap
		.timeline({
			defaults: { ease: ease.glide },
			scrollTrigger: { trigger: ".landing-ticker", scrub: scroll.scrub },
		})
		.fromTo(firstRow, { xPercent: 0 }, { xPercent: -35 }, 0)
		.fromTo(secondRow, { xPercent: -35 }, { xPercent: 0 }, 0);
}

/**
 * The message is typed at poster size, shrinks into its chat bubble, and the
 * bot's reply slams in under it. On wide screens the page holds still for it.
 */
export function animateTextDemo(isWide: boolean) {
	animateSectionOpening("#por-texto");
	const typed = document.querySelector<HTMLElement>("[data-typed-message]");
	if (!typed) return;

	gsap
		.timeline({
			scrollTrigger: isWide
				? {
						trigger: "#por-texto",
						start: "center center",
						end: "+=110%",
						pin: true,
						anticipatePin: 1,
						scrub: scroll.scrub,
					}
				: {
						trigger: ".text-demo",
						start: "top 80%",
						end: "top 20%",
						scrub: scroll.scrub,
					},
		})
		.set(".text-demo-message", {
			scale: isWide ? 2.8 : 2.2,
			transformOrigin: "right top",
		})
		.fromTo(
			typed,
			{ clipPath: "inset(0% 100% 0% 0%)" },
			{
				clipPath: "inset(0% 0% 0% 0%)",
				duration: 1,
				// Monospace: one step per character reads as typing.
				ease: `steps(${typed.textContent.trim().length})`,
			},
		)
		.to(".text-demo-message", {
			scale: 1,
			duration: 0.6,
			ease: ease.transform,
		})
		.from(
			".text-demo .bot-draft-message",
			{ y: travel.drop, opacity: 0, duration: 0.6, ease: ease.slam },
			"-=0.2",
		)
		.from(".text-demo .bot-key", {
			y: travel.slam,
			opacity: 0,
			duration: 0.4,
			ease: ease.overshoot,
			stagger: 0.15,
		});
}

function countUpMonthTotal() {
	const total = document.querySelector<HTMLElement>("[data-amount-cents]");
	if (!total) return;
	const finalText = total.textContent;
	const counter = { cents: 0 };
	// Zeroed before it scrolls into view, so the number never jumps backwards.
	total.textContent = formatReais(0);
	gsap.to(counter, {
		cents: Number(total.dataset.amountCents),
		duration: duration.count,
		ease: ease.slam,
		onUpdate: () => {
			total.textContent = formatReais(Math.round(counter.cents));
		},
		scrollTrigger: { trigger: total, start: scroll.revealStart },
	});
	// GSAP reverts styles, not text.
	return () => {
		total.textContent = finalText;
	};
}

/** The month is printed like a receipt as the reader scrolls. */
export function animateWebPreview() {
	animateSectionOpening("#na-web");
	gsap.from(
		".landing-abilities li",
		slamFrom({
			x: -travel.drop,
			stagger: stagger.row * 1.5,
			scrollTrigger: {
				trigger: ".landing-abilities",
				start: scroll.revealStart,
			},
		}),
	);
	gsap.fromTo(
		".web-preview",
		{ clipPath: "inset(0% 0% 88% 0%)" },
		{
			clipPath: "inset(0% 0% 0% 0%)",
			ease: ease.glide,
			scrollTrigger: {
				trigger: ".web-preview",
				start: "top 80%",
				end: "top 15%",
				scrub: scroll.scrub,
			},
		},
	);
	gsap.from(
		".web-preview-table tbody tr",
		slamFrom({
			x: travel.drop,
			scrollTrigger: {
				trigger: ".web-preview-table",
				start: "top 70%",
			},
		}),
	);
	gsap.from(".web-preview-bar > span", {
		scaleX: 0,
		transformOrigin: "left center",
		duration: duration.spring,
		ease: ease.spring,
		stagger: stagger.row * 1.5,
		scrollTrigger: { trigger: ".web-preview-breakdown", start: "top 60%" },
	});
	gsap.from(
		".web-preview-toast",
		slamFrom({
			y: travel.slam,
			ease: ease.overshoot,
			scrollTrigger: { trigger: ".web-preview-toast", start: "top 75%" },
		}),
	);
	return countUpMonthTotal();
}

/**
 * Waveform bars rise unevenly and close into a wall that inverts the screen;
 * the page stops; the promise slams in word by word and "senha" is struck out.
 */
function animateStatementWall(statement: HTMLElement) {
	// Turns on the full-screen inverted layout (index.css).
	statement.dataset.wall = "";
	const { words } = SplitText.create("#bank-title", { type: "words" });

	// Closes while the section scrolls in, so the pin starts on a full wall.
	gsap.from(".statement-wall > span", {
		yPercent: (barIndex: number) => 15 + ((barIndex * 7) % 16) * 5,
		ease: ease.settle,
		scrollTrigger: {
			trigger: statement,
			start: "top bottom",
			end: "top top",
			scrub: true,
		},
	});

	gsap
		.timeline({
			scrollTrigger: {
				trigger: statement,
				start: "top top",
				end: "+=140%",
				pin: true,
				anticipatePin: 1,
				scrub: scroll.scrub,
			},
		})
		.from(words, {
			scale: 2.4,
			opacity: 0,
			duration: 0.9,
			ease: ease.slam,
			stagger: 0.18,
		})
		// A block covers the word, then collapses into the line through it.
		.fromTo(
			".statement-strike",
			{ "--strike-x": 0, "--strike-y": 1 },
			{ "--strike-x": 1, duration: 0.5, ease: ease.transform },
		)
		.to(".statement-strike", {
			"--strike-y": 0.08,
			duration: 0.5,
			ease: ease.transform,
		})
		.from(".landing-statement > p", {
			y: travel.slam,
			opacity: 0,
			duration: 0.6,
			ease: ease.slam,
		})
		// Holds long enough to be read before the page moves on.
		.to({}, { duration: 0.8 });

	return () => {
		delete statement.dataset.wall;
	};
}

/** Short screens can't fit the full-screen scene, so the words just slam in. */
function animateStatementInline() {
	const { words } = SplitText.create("#bank-title", { type: "words" });
	gsap.from(words, {
		scale: 1.8,
		opacity: 0,
		ease: ease.slam,
		stagger: 0.3,
		scrollTrigger: {
			trigger: "#bank-title",
			start: "top 90%",
			end: "bottom 55%",
			scrub: scroll.scrub,
		},
	});
}

export function animateStatement(isTall: boolean) {
	const statement = document.querySelector<HTMLElement>(".landing-statement");
	if (!statement) return;
	if (isTall) return animateStatementWall(statement);
	animateStatementInline();
}

export function animateAccessSteps() {
	animateSectionOpening("#lista-de-espera");
	gsap.from(".landing-access-steps li", {
		opacity: 0,
		x: -travel.drop,
		ease: ease.slam,
		stagger: 0.3,
		scrollTrigger: {
			trigger: ".landing-access-steps",
			start: "top 90%",
			end: "bottom 65%",
			scrub: scroll.scrub,
		},
	});
}

/** Questions cut in from alternating sides. */
export function animateQuestions() {
	animateSectionOpening("#duvidas");
	gsap.from(
		'#duvidas [data-slot="accordion-item"]',
		slamFrom({
			x: (itemIndex: number) =>
				itemIndex % 2 === 0 ? travel.drop : -travel.drop,
			scrollTrigger: {
				trigger: '#duvidas [data-slot="accordion"]',
				// As soon as it enters: a question reached with Tab is never invisible.
				start: "top bottom",
			},
		}),
	);
}
