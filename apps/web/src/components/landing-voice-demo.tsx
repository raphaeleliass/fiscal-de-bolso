import { RiPlayFill } from "@remixicon/react";
import { BotDraft, formatReais } from "@/components/landing-bot-draft";
import { formatExampleDay } from "@/components/landing-example-dates";

// Illustrative values. The flow is the bot's real one: a voice note of up to
// 10 seconds becomes a draft that waits for Confirmar before it is saved.
const voiceExample = {
	durationLabel: "0:04",
	durationSpoken: "4 segundos",
	transcript: "quarenta e sete e noventa no mercado",
	amountCents: 4790,
	description: "Supermercado",
	category: "Mercado",
	recordedAt: formatExampleDay(0),
};

const waveformBarCount = 64;

// A fixed, speech-like envelope: two sine waves give syllable bumps, and the
// ends taper like a breath. Deterministic, so the render never jumps.
const waveformHeights = Array.from(
	{ length: waveformBarCount },
	(_, barIndex) => {
		const syllables = Math.abs(
			Math.sin(barIndex * 0.71) * 0.62 + Math.sin(barIndex * 0.23) * 0.38,
		);
		const edgeTaper = Math.min(
			1,
			barIndex / 6,
			(waveformBarCount - barIndex) / 6,
		);
		return Math.max(0.12, syllables * edgeTaper);
	},
);

function WaveformBars() {
	return (
		<span className="voice-wave-bars">
			{waveformHeights.map((height, barIndex) => (
				<span
					// The list is static; the index is its identity.
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative bars
					key={barIndex}
					className="voice-wave-bar"
					style={{ height: `${Math.round(height * 100)}%` }}
				/>
			))}
		</span>
	);
}

type LandingVoiceNoteProps = {
	/** Plays the whole example again, from the voice note to the saved row. */
	onReplay: () => void;
};

/** The voice note at display scale, with what was said under it. */
export function LandingVoiceNote({ onReplay }: LandingVoiceNoteProps) {
	return (
		<figure className="voice-note" aria-labelledby="voice-note-caption">
			<div className="voice-wave">
				<button
					type="button"
					className="voice-play"
					onClick={onReplay}
					aria-label="Rever o exemplo"
				>
					<RiPlayFill aria-hidden="true" size={22} />
				</button>
				{/* Two copies of the same bars: the played one is revealed over the
				    unplayed one as the playhead moves. */}
				<span className="voice-wave-track" aria-hidden="true">
					<WaveformBars />
					<span className="voice-wave-played" data-voice-played>
						<WaveformBars />
					</span>
				</span>
				<span className="voice-duration">
					<span className="sr-only">Mensagem de voz de </span>
					<span aria-hidden="true">{voiceExample.durationLabel}</span>
					<span className="sr-only">{voiceExample.durationSpoken}</span>
				</span>
			</div>
			<figcaption id="voice-note-caption" className="voice-transcript">
				<span className="sr-only">Você diz: </span>
				<q data-voice-transcript>{voiceExample.transcript}</q>
			</figcaption>
		</figure>
	);
}

/** The bot's answer to the voice note, the tap on Confirmar and the saved row. */
export function LandingVoiceDraft() {
	const amount = formatReais(voiceExample.amountCents);
	return (
		<figure className="voice-draft" aria-labelledby="voice-draft-caption">
			<BotDraft
				amountCents={voiceExample.amountCents}
				description={voiceExample.description}
				category={voiceExample.category}
				pressedKey="Confirmar"
				savedMessage="Despesa registrada no Fiscal de Bolso."
				afterSaved={
					<div className="voice-ledger-row" data-voice-row>
						<span className="voice-ledger-label">No seu histórico</span>
						<span className="voice-ledger-entry">
							<time>{voiceExample.recordedAt}</time>
							<span className="voice-ledger-description">
								{voiceExample.description}
							</span>
							<span className="voice-ledger-category">
								{voiceExample.category}
							</span>
							<span className="voice-ledger-amount">{amount}</span>
						</span>
					</div>
				}
			/>
			<figcaption
				id="voice-draft-caption"
				className="voice-draft-caption"
				data-voice-caption
			>
				Exemplo com valores fictícios.
				{/* The draft and its keyboard are hidden once saved; say what happened. */}
				<span className="sr-only">
					{" "}
					O bot respondeu {amount} · {voiceExample.description} ·{" "}
					{voiceExample.category} e pediu confirmação. Depois de Confirmar, a
					despesa foi registrada.
				</span>
			</figcaption>
		</figure>
	);
}
