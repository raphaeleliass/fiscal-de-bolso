---

version: 1
slug: "src-routes-login-tsx"
primary_target: "src/routes/login.tsx"
related_targets: ["src/routes/forgot-password.tsx","src/routes/reset-password.tsx","src/components/sign-in-form.tsx","src/components/sign-up-form.tsx"]
---

# Auth screens (login, invite sign-up, invite states, forgot/reset password)

Mode: Operate. Audience: returning approved users (often on a phone, sometimes from a bot link) and invited newcomers, in equal weight. Task: sign in or create an account; understand in seconds that expenses are sent on Telegram and reviewed on the web. Proof: only true facts: the real current month and the fact that the dashboard's largest figure is that month's total, shown masked; no invented values. The landing's Telegram demo is not repeated here. Constraints: auth logic, schemas, Better Auth calls and guards unchanged; existing copy kept; the established Mist world (DESIGN.md) with no new tokens. Decision (2026-12-09): the thermal-receipt direction was dropped as too far from the rest of the site.

## Direction contract

THESIS: The auth screen shows the one figure the app exists to answer, this month's total, at display scale and masked until you sign in. It refuses the centred card in a void, the hero split with a brand panel, and repeating the landing's chat demo.
OWN-WORLD: Mist as shipped: near-black ground, one charcoal form panel with a 1px border, hairline rules, JetBrains Mono tabular figures, Geist Mono body, the light Sera primary button. No accent colour; the masked figure is digit-sized muted-foreground blocks on the baseline (R$ ▮▮▮,▮▮, no thousands group so it implies no magnitude) against a dimmer currency sign and separators; the title and primary button keep the top contrast.
STORY: On sign-in the visitor sees R$ ▮▮▮,▮▮ above the real month name, understands their total waits behind the login, reads the title and help, fills the fields and enters; while the request runs the blocks pulse in sequence. Other states drop the figure (newcomers have no total); a state with its own true fact shows it in the same row as text (sign-up: the masked invited address; reset sent: the address the link went to). States with nothing to fill in drop the panel: one primary action, 'Voltar ao login' as a quiet text link.
FIRST VIEWPORT: Header; the masked figure spanning the grid at display scale (up to 6rem), a hairline rule under it with the caption row (Total de <mês de ano> · oculto até você entrar). Below on the landing hero grid (1fr + 27rem): left the title and help, right the bordered form panel with the full-width primary button and invite note band. On mobile the figure, title, then the panel with the action above the fold.
FORM: Masked amount, my ranked candidate #7 (dealt by the re-roll), seed:7e1ffdd854b89d57. Signature: the masked month total; its blocks appear one by one on load and pulse in sequence while the sign-in request runs; static under reduced motion. Replaces the Site-section direction on 2026-12-09 after the user asked for something unique.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
