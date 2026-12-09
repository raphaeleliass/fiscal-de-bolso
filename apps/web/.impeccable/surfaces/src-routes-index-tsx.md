---

version: 1
slug: "src-routes-index-tsx"
primary_target: "src/routes/index.tsx"
related_targets: ["src/components/landing-voice-demo.tsx","src/components/landing-waitlist-form.tsx"]
---

# Landing page

Mode: Persuade. Audience: invited-curious visitors, mostly on a phone from a shared link, deciding whether to join the waitlist; returning invitees who only need "Entrar". Action: join the waitlist with the e-mail field working in the first viewport. Belief: "I say or type what I spent, and nothing is saved until I confirm." Proof: only shipped behaviour (voice note up to 10 s, free text like "12,50 Café", the real draft reply "R$ 47,90 · <descrição> · <categoria>" + "Confirme em até 15 minutos para registrar." with Confirmar / Cancelar / Alterar categoria, the 12 real categories, "Despesa registrada no Fiscal de Bolso.", web month total, Por categoria, Buscar em todos os meses, Desfazer); amounts labelled illustrative. Access stays invite + approval. Constraints: Mist world (DESIGN.md), no new tokens, no Telegram blue, no phone frame; waitlist logic, signed-in redirect, header and privacy page unchanged.

## Direction contract

THESIS: The landing leads with the moment the bot repeats your expense back and waits for your OK. It refuses the split hero (copy left, device right), the equal-card steps/reasons rows, and dashboard-chart bragging.
OWN-WORLD: Mist as shipped: near-black ground, charcoal panels with 1px borders, hairline rules, JetBrains Mono display, Geist Mono body, tabular R$ figures, light Sera primary button, secondary tonal keys for the bot's inline keyboard. Voice is drawn as a display-scale waveform of square bars, played portion in foreground, unplayed in muted.
STORY: The visitor sees a voice note play, reads what was said, sees the bot answer with amount · title · category and three buttons, sees Confirmar pressed and the row land in the web ledger; reads the one-line promise, types the e-mail and joins. Scrolling: text works the same way, the web is where you search, fix and undo, no bank access, then the waitlist again, FAQ, footer.
FIRST VIEWPORT: Full-width waveform band (play glyph, ~64 bars up to 7rem tall, 0:04) under the header; beneath it a two-column row: left the transcript in quotes then the bot draft card with its keyboard and the landed ledger row; right the h1, one lead line and the working e-mail form. On mobile: h1, waveform, card, form; action above the fold.
FORM: "Fale o gasto", my ranked candidate #5 (dealt by the roll), seed:4aef1a64bd42c3e6. Signature: waveform playhead sweep → transcript appears → draft card rises → Confirmar presses → saved line + ledger row slide in, ~1.4 s, once; static final state under reduced motion.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
