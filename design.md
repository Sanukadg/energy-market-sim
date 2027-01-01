# Energy Market design system

Theme: Hallmark's Console, graphite. Tokens live in `frontend/src/tokens.css`, components in `frontend/src/index.css`. Never write a colour or font outside the tokens.

- **Two signals.** Amber (`signal`) is what a person set: demand, bids, the current tab, the one primary button. Blue (`cool`) is what the market measured: cleared MW, prices, profit. Never swap them. Green and red are for outcomes and errors only.
- **Type.** Host Grotesk for everything read. Atkinson Hyperlegible Mono (`.m`, `td.n`) for figures, dates and ids, never for labels or buttons.
- **Surfaces.** `.panel` is one surface split by hairlines (`.seam`, `.split`). No shadows, no card inside a card.
- **The market day** (`components/MarketDay.tsx`) is the signature: 24 columns, grey committed, amber market, blue cleared, pale mark offered, price on its own strip. Use it wherever a whole day is shown.
- **Tables** use `.ledger`, with `.pin` to hold the first column on a phone. Right-align numbers with `.n` and put the unit in the head.
- **States.** `Loading`, `Empty` and `Notice` are in `components/console.tsx`. Hairline figures appear only on the login and in empty states.
- **Copy.** Sentence-case labels, no dashes as punctuation, no dot-joined strings.
