# openpave-deck

Generate a beautiful **C&R-branded HTML presentation deck** from an explicit slide DSL.
The skill is a pure renderer — *you* (the calling LLM) decide the slide type for every
slide. There is no auto-detection or auto-pagination.

---

## Authoring Philosophy — read this first

When asked to turn a Dropbox Paper / proposal / report into a deck, follow this rule:

> **Stay true to the source. Don't miss anything. Don't invent anything. Shorten where
> possible. Design every slide. The order of slides should match the order of sections
> in the source paper.**

Concretely:

1. **Read the source paper end-to-end first.** Use `dropbox_read` if it's a Dropbox Paper.
   Confirm the URL/path with the user if there's any ambiguity — there are often multiple
   versions.
2. **Map paper sections → slides 1:1, in order.** §1 Exec Summary → slide 2,
   §1.1 → slide 3, etc. Don't reorder for "narrative flow"; the author already chose the order.
3. **Every fact, number, and bullet must trace to a line in the paper.** No invented
   stats, fabricated quotes, or made-up credentials. If you can't cite the line, cut it.
4. **Shorten, don't expand.** A 7-row feature table becomes 7 short bullets, not 4
   bullets plus 3 invented ones. A long paragraph becomes one tight sentence.
5. **Design every slide** — never a wall of bullets. Pick the slide type that best
   matches the content shape (3 items → `feature-grid`; before/after → `compare`;
   numbered phases → `process-steps`; one big idea → `big-statement`).
6. **PAVE-themed slides only for PAVE-specific content.** If the paper mentions PAVE
   Studio in §1.2, that's the *only* slide that should use a `pave-*` type. Every other
   slide is C&R themed. Don't sprinkle PAVE slides for visual variety.
7. **Cluster theme switches.** If you do have multiple PAVE slides, put them in one
   contiguous block. Minimise C&R↔PAVE transitions.

---

## Workflow

```bash
# 1. Read the source paper
dropbox_read "/CnR/Client/Project/proposal.paper"

# 2. Author the deck DSL → /tmp/deck.md (see syntax below)

# 3. Fetch client logo
node /path/to/openpave-deck/index.js fetch-logo \
  --client "Acme" --domain acme.com --output /tmp/acme-logo.png

# 4. Render — pick the theme:
#   light  → C&R light deck (white bg, blue)
#   dark   → PAVE dark deck  (cobalt bg, lime)
node /path/to/openpave-deck/index.js light /tmp/deck.md \
  --client Acme --client-logo /tmp/acme-logo.png

# 5. Open the result
open /tmp/<deck-title>-deck/index.html
```

---

## Theme selection — two subcommands

There are exactly two ways to render a deck. Pick one based on the audience:

| Command | When to use |
| --- | --- |
| `deck light <input>` | C&R light theme. Default for client-facing C&R proposals. Any `pave-*` slide types in the DSL are remapped to their C&R equivalents before rendering. |
| `deck dark <input>`  | PAVE dark theme. Use for PAVE platform pitches, internal PAVE docs, or any deck where PAVE is the brand on stage. Any generic slide types are remapped to their `pave-*` equivalents. |

There is **no** "mixed" or "as-authored" mode. The subcommand decides the theme for the whole deck. Author your DSL with whichever slide types feel natural — the renderer will translate them to match.

**Remap tables** (live: `deck list-themes`):

`dark` (light → PAVE):
```
title          → pave-cover
split          → pave-split
case-study     → pave-case-study
big-statement  → pave-statement
thank-you      → pave-thank-you
compare, process-steps  already dark by default
feature-grid, stats-grid, pricing-table, client-grid, phase-bars
                        no PAVE equivalent — stay light (warning)
```

`light` (PAVE → C&R):
```
pave-cover      → title
pave-split      → split
pave-case-study → case-study
pave-statement  → big-statement
pave-thank-you  → thank-you
pave-content    → split
pave-divider    → big-statement
pave-sides, pave-arch, pave-timeline, pave-quote
                        no C&R equivalent — stay dark (warning)
```

---

## DSL syntax

A deck file has front-matter `@key: value` lines, then one or more slide blocks:

```
@title: My Deck Title
@client: Acme
@contact-name: Anne So
@contact-email: anne.so@candrholdings.com

::: slide type=<slide-type>
key: value
key: value
list-key:
  - item one
  - item two
nested-list:
  - title: First
    body: Description
  - title: Second
    body: Description
:::
```

Front-matter keys: `@title`, `@client`, `@contact-name`, `@contact-email`.

CLI flags `--client` and `--client-logo` override `@client`.

Every slide is rendered exactly as authored — no pagination, no auto-detection. If a
slide overflows, fix it in the DSL.

---

## Slide types reference

### C&R light theme

#### `title` — cover slide
```
::: slide type=title
title: Above-Ground <em>Photo</em><br/>Verification System
tagline: Proof-of-Concept Proposal · v2.0
meta-tags:
  - C&R Wise AI Limited
  - 13 April 2026
  - Customer Installation Services
:::
```

#### `split` — text + stat panel (best for "intro a topic with a hero number")
```
::: slide type=split
kicker: Executive Summary
title: AI-Powered <em>Visual Verification</em>
body: One short paragraph explaining the slide.
bullets:
  - <strong>Pilot scope</strong> — 2 use cases
  - <strong>Timeline</strong> — 8–10 weeks
variant: blue
big-number: 200k
big-icon: hk-dollar-sign
big-label: HKD · Phase 1
:::
```

#### `feature-grid` — 3 to 6 cards in a single row
```
::: slide type=feature-grid
kicker: Solution Overview
title: Five <em>Verification Modules</em>
intro: Optional one-line lead.
items:
  - icon: fire
    title: Exhaust Pipe
    body: One-sentence description.
    accent: blue
  - icon: link
    title: Pipe Joint
    body: One-sentence description.
    accent: accent
:::
```
Accents: `blue`, `accent` (lime), `light`, `green`. Icons are FontAwesome 6 solid names
(no `fa-` prefix).

**Hard rule:** if you have 5 cards, put all 5 in one row. Never have one orphan card on
a second row. The renderer already enforces `grid5` and `grid6`; just keep counts to
3, 4, 5, or 6.

#### `stats-grid` — 4 big numbers
```
::: slide type=stats-grid
kicker: Success Metrics
title: How We'll <em>Measure Success</em>
stats:
  - value: <10s
    label: Per-photo processing
    variant: accent
  - value: >99%
    label: Sync reliability
:::
```
Variants: `accent` (lime), `light` (blue tint), or omit for default. Max 4 stats.

#### `compare` — left vs right (with `theme: cnr` to stay light)
```
::: slide type=compare
theme: cnr
kicker: Demarcation
title: Who Does What
left:
  title: C&R
  items:
    - Discovery and requirements
    - AI model development
right:
  title: Towngas
  items:
    - Provide sample images
    - Provide API access
:::
```

Without `theme: cnr` this renders dark/PAVE — usually you want `theme: cnr`.

#### `process-steps` — numbered phases (with `theme: cnr` to stay light)
```
::: slide type=process-steps
theme: cnr
kicker: Timeline · 8–10 Weeks
title: Six Phases to <em>Pilot Deployment</em>
intro: Optional lead.
steps:
  - num: 01
    icon: magnifying-glass
    title: Discovery
    duration: 1 week
    body: One-sentence description.
:::
```

Without `theme: cnr` → PAVE dark theme. Use 4–6 steps.

#### `pricing-table` — itemised cost table
```
::: slide type=pricing-table
kicker: Investment · Phase 1
title: HKD <em>200,000</em> · Total
intro: Optional lead.
rows:
  - label: Discovery & Planning
    value: HKD 12,000
    note: Requirements, data collection
  - label: Phase 1 Total
    value: HKD 200,000
    note: All-inclusive
:::
```
Sized to fit up to 8 rows. Keep total row last.

#### `big-statement` — one bold sentence, full bleed
```
::: slide type=big-statement
kicker: Anti-Fraud · Optional Scope
title: One unit photographed from <em>multiple angles</em>, submitted as evidence for several.
body: Optional supporting line.
:::
```

#### `client-grid` — logo wall
#### `case-study` — case-study layout
#### `phase-bars` — rising bar chart with "WE ARE HERE" highlight
#### `thank-you` — closing contact slide

```
::: slide type=thank-you
title: Let's <em>Build</em>.
body: Proposal validity — 30 days from issue.
contact-name: Anne So, Chief Strategy Officer
contact-email: anne.so@candrholdings.com
:::
```

### PAVE dark theme — use sparingly, only for genuine PAVE content

#### `pave-divider` — section break into PAVE territory
```
::: slide type=pave-divider
kicker: Section 03 &mdash; Feasibility Study
title: Where do we<br>start?
body: No big-bang rewrite means we start small and prove it. <em class="accent-text">Two slices</em>, chosen to prove the model without disrupting the live system.
bg-image: assets/bg/two-slices.jpg     # if set, slide uses full-bleed hero-bleed by default
variant: hero-bleed                      # explicit. Other options: accent | gradient
:::
```
**Variants:**
- `hero-bleed` (default when `bg-image` is set) — full-bleed bg image with cobalt gradient overlay
- `accent` — lime-green background; PAVE + client logos auto-swap to **dark**
- `gradient` — cobalt/purple gradient (the original look)

#### `pave-cover` — full-bleed cover slide
```
::: slide type=pave-cover
bg-image: assets/bg/cover-hero.jpg
kicker: Feasibility Study &middot; v1.0
title: HKTB QTS<br>Modernisation
body: A structured assessment of the path off the JSF/OpenFaces stack.
meta-tags:
  - 4 phases &middot; 12 weeks
  - HKD 200k &middot; Phase 1
  - Signed feasibility report
:::
```
PAVE × client lockup top-left, title block bottom-left, brand-bar bottom.

#### `pave-quote` — big oversized testimonial / verdict (light bg)
```
::: slide type=pave-quote
kicker: Industry analyst &middot; NEON 2024
title: JSF and OpenFaces are end-of-life&hellip; modernisation is not optional.
attribution: NEON &middot; Java EE modernisation report, p.14
smaller: true                # use 60px instead of 72px for long quotes
variant: accent              # optional &mdash; lime bg instead of white
:::
```
On white (default) or lime (`variant: accent`) backgrounds, the PAVE wordmark and client logo
automatically swap to **dark** so they remain visible. **Rule:** light backgrounds → dark logos.

#### `pave-sides` — two-panel "sides" diagram (e.g. Studio / Agents)
```
::: slide type=pave-sides
kicker: &sect; 4 &middot; One system, two sides
title: One system, two sides
intro: Build-time and run-time, working off the same data model.
join-icon: arrow-left-right        # any lucide icon name
left:
  logo: assets/logos/pave/studio.png
  kicker: Powered by PAVE Studio
  title: Build the system
  body: Agentic coding at build-time. Fast, opinionated, observable.
  footer: &sect; 4.1 &middot; Studio
right:
  logo: assets/logos/pave/agents.png
  kicker: Powered by PAVE Agents
  title: Run the system
  body: AI agents at run-time. Sit beside the human doing the work.
  footer: &sect; 4.2 &middot; Agents
outro: This is the shape &mdash; the next four slides show each side in detail.
:::
```

#### `pave-arch` — target-stack architecture diagram
```
::: slide type=pave-arch
kicker: &sect; 3.2 &middot; Target stack
title: What we will build &mdash; the digitisation piece
intro: Three surfaces, one shared database.
rows:
  - heading: 01 &middot; What we will build &mdash; the digitisation piece
    boxes:
      - label: Public surface
        name: QTS consumer listing
        sub: React &middot; Next.js &middot; CDN
        color: var(--pave-light-blue)
      - label: Reviewer back-office (internal)
        name: Assessor scoring &middot; reviewer queues
        sub: React &middot; Next.js
        accent: true
      - label: Merchant surface
        name: Application intake
        sub: React &middot; Next.js
:::
```
`color` overrides the label colour. `accent: true` gives the box a lime border + tint.

#### `pave-timeline` — vertical timeline
```
::: slide type=pave-timeline
kicker: Phase 1 &middot; Discovery &amp; Mobilisation
title: D&amp;M timeline
items:
  - title: Week 1 &mdash; Kick-off
    body: Stakeholder alignment, success criteria, access provisioning.
  - title: Week 2-3 &mdash; Discovery sprints
    body: Architecture audit, code archaeology, dependency mapping.
  - title: Week 4 &mdash; Feasibility report
    body: Findings, risks, slice candidates, costed roadmap.
    dim: true                  # greys out the dot (use for "later" items)
:::
```

#### `pave-thank-you` — dark closing slide
```
::: slide type=pave-thank-you
kicker: Next steps
title: Thank you.
body: Questions, kick-off scheduling, and access provisioning &mdash; let&rsquo;s talk.
contact-name: Anne So
contact-email: anne.so@candrholdings.com
meta-tags:
  - C&R Wise AI Limited
  - HKTB QTS &middot; v1.0
:::
```
Dark variant of `thank-you` with lime-bordered pill chips.

#### `pave-statement`, `pave-content`, `pave-case-study`, `pave-split`

Same structure patterns as their C&R counterparts but with the dark theme.

---

### PAVE component classes — for ad-hoc HTML in `body:` fields

When the standard slide types don't fit, drop raw HTML into `body:` using these component
classes (all defined in `_head.html`, scoped under `.slide.pave`):

| Class | Purpose |
| --- | --- |
| `card-clip` (+ `.blue`, `.gold`) | Clipped-corner card with neon-accent border |
| `card-num` + child `.big-n` | Numbered card with oversized faded number in the corner |
| `card-glass` | Translucent glass card with inset accent glow |
| `card-bracket` | Corner-bracket card (`::before`/`::after` accent corners) |
| `card-tag` (+ `.blue`, `.gold`) | Mono uppercase label inside a card |
| `card-h` / `card-p` | Card headline / body paragraph |
| `p-icon-circle` (+ `.blue`, `.gold`) | Round icon container; lime is default |
| `sides` / `side-panel.left|.right` / `side-join` | Two-panel diagram (see `pave-sides`) |
| `arch-box` (+ `.accent`) | Architecture box; lime tint when `.accent` |
| `timeline` / `timeline-item` / `timeline-dot` (+ `.dim`) | Vertical timeline |
| `quote-block` (+ `.smaller`) | Oversized display quote |
| `tag.lime|.blue|.gold|.red|.green` | Small inline pill |

### PAVE variant classes — applied to `.slide.pave`

| Class | Effect |
| --- | --- |
| `pave-gradient` | Cobalt → purple → cobalt gradient bg |
| `pave-surface` | Slightly lifted `#111827` surface bg |
| `pave-accent-bg` | Lime-green bg &mdash; **logos swap to dark** |
| `pave-light` | White bg &mdash; **logos swap to dark** |
| `pave-hero-bleed` | Full-bleed bg image + dark gradient overlay |
| `pave-cover` | Padding stripped; bottom-anchored content block |

**Light-background rule (locked):** any slide on a white / lime / pale background MUST swap the
PAVE wordmark to the black lockup. The CSS does this automatically as long as `pave-accent-bg`
or `pave-light` is on the slide element &mdash; do not hand-swap.


---

## Authoring rules — quick reference

| Rule | Why |
| --- | --- |
| Map paper sections 1:1 in order | Don't reorder the author's narrative |
| Every bullet traces to a paper line | No fabrication, ever |
| Shorten, don't expand | Decks are not papers |
| 3, 4, 5, or 6 cards per `feature-grid` | Single row, no orphans |
| Max 4 `stats-grid` stats | Layout breaks past 4 |
| `compare` and `process-steps` need `theme: cnr` | Otherwise they're dark/PAVE |
| Pricing tables ≤ 8 rows | Fits the frame |
| One PAVE block, contiguous | Minimise theme thrash |
| `pave-*` types for PAVE-specific content only | Anti-fraud, pricing, architecture are *not* PAVE topics |
| Use `<em>...</em>` for accent words in titles | Adds the lime underline treatment |

---

## Chrome behaviour (handled by renderer)

- **Logo area:** if `--client-logo` is provided, only the logo is shown (never logo + text
  duplicated). If no logo, the client name is shown as text. This applies to title,
  C&R chrome, and PAVE chrome.
- **C&R logo** flips automatically (black on light slides, white on title/PAVE).
- **Slide visibility**: slide 1 is shown on first paint regardless of `?slide=` URL.
- **Overflow:** `.slide.cnr .content` clips at the frame so overlong slides don't bleed.

---

## CLI

### `light <input.md>` and `dark <input.md>`

```
node /path/to/openpave-deck/index.js light <input.md> \
  [--output-dir <dir>]        # defaults to <inputDir>/<slug>-deck
  [--client <name>]           # overrides @client front-matter
  [--client-logo <path>]      # copied to assets/, used in chrome
  [--contact-name <name>]
  [--contact-email <email>]

node /path/to/openpave-deck/index.js dark <input.md> [same options]
```

`light` renders the deck in the C&R light theme (white bg, blue accents).
`dark` renders the deck in the PAVE dark theme (cobalt bg, neon lime accents).
See the **Theme selection** section above for the remap tables.

Output goes to `<input-dir>/<slugified-title>-deck/index.html`.

### `fetch-logo`

```
node /path/to/openpave-deck/index.js fetch-logo \
  --client "<name>" \
  [--domain <example.com>] \
  [--output <path>]
```

Always pass `--domain` for best results. Falls back to Google's faviconV2 service.

### `list-themes`

Show the two themes (`cnr` / `pave`) and per-slide-type theme defaults.

---

## Stage size

All slides are 1920 × 1080 and scaled to fit the viewport.

---

## Common pitfalls

1. **Using the wrong source doc.** Multiple versions of the same paper often exist
   (`v2`, `v3`, `v4`, `PoC`, `SoW`). Confirm the URL/path with the user.
2. **Inventing pricing or stats** to "fill out" a slide. Cut the slide instead.
3. **Picking PAVE slide types for non-PAVE content** because they look cooler. They
   confuse the reader about what's being pitched.
4. **5-card `feature-grid` causing an orphan.** Renderer handles `grid5`/`grid6` —
   just keep counts to 3, 4, 5, or 6.
5. **Pricing table with 10+ rows** → overflows. Consolidate sub-items into notes.
6. **Long bullets** (>12 words) → wrap awkwardly. Shorten or split.
