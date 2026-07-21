---
name: deck
description: Use when generating HTML slide decks with the PAVE Design System — AI/tech proposals, F&A automation decks, enterprise AI presentations, or any deck needing the PAVE dark + lime-green accent visual language
---

# PAVE Deck

## Overview

Generate self-contained 1920×1080 HTML slide decks using the **PAVE Design System**. Single-command CLI produces a complete HTML file with inline CSS, embedded logos, keyboard navigation, a fixed 5px gradient brand bar at the viewport bottom, and a fixed slide number at the bottom-right.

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
   matches the content shape (3 items → `grid-cards`; before/after → `vs`;
   numbered phases → `step-cards` or `flow`; one big idea → `highlight`).
6. **Use `content` slides with `row` blocks for multi-card layouts.** Cards in a `row`
   with `columns: 2` or `columns: 3` create professional grid layouts. Never stack cards
   as full-width blocks.

---

## Viewport Architecture — MANDATORY RULES

These rules are **non-negotiable invariants**. Every deck must obey them. If you modify the deck generator, verify each rule still holds by testing with a non-16:9 viewport (e.g. 1920×800, 1280×800).

### Rule 1: Cover-mode scaling — no letterboxing

The deck uses `Math.max(sx, sy)` (cover mode), NOT `Math.min` (fit mode). This means:
- The slide always fills the full viewport width
- Top and bottom edges may be clipped when the viewport is wider than 16:9
- **Never switch to `Math.min`** — letterboxing is unacceptable

```js
const s = Math.max(sx, sy);  // COVER mode — always
```

### Rule 2: Two layers — viewport-fixed vs slide-absolute

The deck has two distinct element layers. **Never mix them**:

| Layer | Position | Container | When to use |
|-------|----------|-----------|-------------|
| **Viewport-fixed** | `position:fixed` | Outside `.slide-wrapper` | Elements that must never be clipped by scaling |
| **Slide-absolute** | `position:absolute` | Inside `.slide` | Elements that are part of slide content |

**Violating this rule is the #1 cause of bugs.** If an element must be visible in every viewport, it MUST be `position:fixed` at the viewport level. If it's inside the scaled `.slide-wrapper`, it WILL get clipped on non-16:9 viewports.

### Rule 3: Viewport-fixed elements

These four elements are `position:fixed` and sit outside the `.slide-wrapper`:

| Element | CSS | Behavior |
|---------|-----|----------|
| **Brand bar** | `position:fixed;bottom:0;left:0;right:0;height:5px;z-index:150` | 5px gradient (`--accent`→`--blue`→`--accent`). On `accent-bg` slides, JS toggles `.accent` class → `background:var(--base);opacity:0.85`. Always visible. `pointer-events:none`. |
| **Slide number** | `position:fixed;bottom:16px;right:40px;z-index:150` | Monospace `01`/`02`/etc. On `accent-bg` slides, JS toggles `.accent` class → `color:rgba(10,15,30,0.55)`. Always visible. `pointer-events:none`. |
| **Nav bar** | `position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:200` | Frosted pill. Auto-hides after 3s idle (`.idle` class → `opacity:0;translateY(20px)`). Returns on mouse/touch. |
| **Hint** | `position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:100` | "Arrow keys / Space to navigate · F for fullscreen". Auto-hides with nav. |

**Never move any of these inside `.slide-wrapper` or change them to `position:absolute`.**

### Rule 4: Slide-absolute elements (clipped by scaling, must use --clip)

These elements are inside the scaled slide and may be clipped. They **must** use `--clip-top` and `--clip-bottom` offsets to stay in the visible area:

| Element | CSS | Clip rule |
|---------|-----|-----------|
| **Logo bar** | `position:absolute;top:calc(60px + var(--clip-top,0px))` | PAVE logo **top-left**, client logo **top-right**. Uses `--clip-top` so logo stays visible when top is clipped. |
| **Slide content** | `padding:calc(120px + var(--clip-top,0px)) ... calc(80px + var(--clip-bottom,0px))` | All `.slide` padding uses clip offsets to keep content in the visible zone. |
| **Center-xy (divider)** | `padding:calc(130px + var(--clip-top,0px)) ... calc(90px + var(--clip-bottom,0px))` | Section dividers use larger clip-aware padding. |

**If you add a new slide-absolute element, you MUST offset it with `var(--clip-top)` or `var(--clip-bottom)`.** Elements at `top:0` or `bottom:0` without clip offsets will be invisible on wide viewports.

### Rule 5: Logo bar layout

The logo bar uses `justify-content:space-between` with two children:

```
┌─────────────────────────────────────────────────────┐
│ [PAVE logo]                    [Client logo]        │
│  .brand-left                   .brand-right         │
│  height:42px                   height:42px          │
└─────────────────────────────────────────────────────┘
```

- **PAVE logo** is always in `.brand-left` — never centered, never on the right
- **Client logo** is always in `.brand-right` — never on the left
- No `×` separator between them
- The slide number is NOT in the logo bar — it's a viewport-fixed element (Rule 3)
- On dark backgrounds (`.title-slide`, `.section-divider`, `.accent-bg`): apply `filter:brightness(0);opacity:0.7-0.85` to invert the BLK logo variant to white

### Rule 6: Clip variable calculation

`scaleDeck()` sets `--clip-top` and `--clip-bottom` on the `#deck` element:

```js
const clip = overflowY / s;  // overflow in CSS pixels, not screen pixels
deck.style.setProperty('--clip-top', clip + 'px');
deck.style.setProperty('--clip-bottom', clip + 'px');
```

- `clip` is measured in the slide's coordinate system (divided by `s`), not the screen's
- Both top and bottom clip are equal (centered overflow)
- Any new slide-absolute element must use these variables

---

## When to Use

- AI/tech proposal decks for enterprise clients
- F&A automation approach presentations
- Any deck needing PAVE dark (#0a0f1e) + lime-green accent (#e4fe54) visual language
- When the audience expects a premium, tech-forward aesthetic

## Quick Reference

```bash
# Generate deck from JSON (pave is the default theme)
node src/cli/deck.js generate -i content.json -o deck.html --open

# Explicit pave subcommand (same as above)
node src/cli/deck.js pave generate -i content.json -o deck.html --open

# Light theme
node src/cli/deck.js light generate -i content.json -o deck.html --open

# Output sample JSON (starting template)
node src/cli/deck.js sample -o sample-pave.json

# List available background images
node src/cli/deck.js list-bg
```

| Option | Description |
|--------|-------------|
| `-i, --input <file>` | Content JSON (required) |
| `-o, --output <file>` | Output HTML path (default: `tmp/<title>.html`) |
| `--pave-logo <file>` | PAVE logo override |
| `--cnr-logo <file>` | C&R logo override |
| `--client-logo <file>` | Client logo for logo bar |
| `--open` | Open in browser after generation |

## Slide Types

| Type | Purpose | Key Features |
|------|---------|--------------|
| `cover` | Full-bleed cover | Logo bar, title, subtitle, date, tags, powered-by C&R |
| `divider` | Section break | Full-bleed bg image, centered label + title |
| `content` | General content | Label, headline, body + flexible `blocks[]` |
| `grid-cards` | Card grid | `card-clip` with cut-corner clip-path, 2 or 3 cols |
| `step-cards` | Numbered steps | `card-num` with watermark number, 2 or 3 cols |
| `highlight` | Key statement | Full neon `#e4fe54` background, quote-style |
| `vs` | Comparison | Side-by-side bad vs good with red/green |
| `flow` | Process flow | Horizontal pipeline with centered arrows between steps |
| `thank-you` | Closing slide | Logos, contacts, date |

## Card Types (content blocks)

All card types work inside `blocks[]` on any `content` slide. Use `row` blocks to lay out multiple cards in horizontal grids.

| Card | Visual | Best For |
|------|--------|----------|
| `card-clip` | Cut-corner clip-path + coloured border | Primary content, paired comparisons |
| `card-num` | Watermark number behind content | Steps, phases, numbered items |
| `card-glass` | Frosted glass + inset glow shadow | Feature showcases, premium content |
| `card-bracket` | Corner bracket pseudo-element frames | Architecture, boundaries, specs |
| `card-stat` | Large number + label + optional delta | KPIs, metrics, pricing figures |
| `card-icon` | Coloured icon box + title + description | Feature grids, capability lists |
| `card-tier` | Plan card with featured variant + pill badge | Pricing tiers, partner levels |
| `card-table` | Styled table with header + hover rows | Data, specs, comparisons |

## Layout: `row` Block

Use `row` to arrange cards in horizontal grids. Every multi-card layout **must** use `row` — never stack cards as full-width blocks.

```json
{ "type": "row", "columns": 2, "blocks": [
  { "type": "card-stat", "variant": "accent", "label": "Metric", "value": "99%" },
  { "type": "card-glass", "variant": "blue", "tag": "Feature", "title": "Title", "description": "Desc" }
]}
```

`columns` creates a `grid-2` or `grid-3` CSS grid. 2 or 3 columns supported.

## Callout

Insight banner with a subtle 2px accent bar (40% opacity — intentionally understated, not a loud neon bar). Lightbulb icon in a tinted square.

```json
{ "type": "callout", "variant": "lime|blue|red|cyan|yellow", "text": "Callout text with <b>bold</b>" }
```

| Variant | Color | Use For |
|---------|-------|---------|
| `lime` | Green accent | Tips, best practices |
| `blue` | Blue | Info, context |
| `yellow` | Amber | Caution, caveats |
| `red` | Red | Warnings, anti-patterns |
| `cyan` | Cyan | Design notes |

**Design rule:** Callouts must never use `border-radius` + `border-left` — that's a generic AI design cliché. The PAVE callout uses a top accent bar + icon square.

## Content JSON Structure

```json
{
  "title": "Deck Title",
  "cover": {
    "title": "Cover <span class='accent-text'>Title</span>",
    "subtitle": "Tagline",
    "date": "C&R Advisory · July 2026",
    "bgImage": "bg:title",
    "tags": [
      { "text": "Category", "color": "lime" },
      { "text": "Tech", "color": "blue" }
    ]
  },
  "slides": [
    { "type": "content", ... },
    { "type": "grid-cards", ... }
  ]
}
```

**Bg image shortcuts:**
- `"bg:title"`, `"bg:tech"`, `"bg:design"`, `"bg:start"`, `"bg:complete"`, `"bg:discover"`, `"bg:write"`, `"bg:fashion"`, `"bg:products"` — PAVE deck bg shortcuts (9 curated backgrounds)
- `"branding:filename.jpg"` — C&R Dropbox branding folder images
- Full local path (e.g. `tmp/pave/deck/bg/unsplash-ai-neural.jpg`) — any image file
- URL — remote image (not embedded)

Background catalog: `tmp/pave/deck/bg/README.md`

## Slide Schemas

### `cover`
```json
{
  "title": "Main Title",
  "subtitle": "Optional subtitle",
  "date": "Date line",
  "bgImage": "bg:title",
  "clientName": "Client",
  "tags": [{ "text": "Tag", "color": "lime|blue|green|gold|red|cyan|purple" }]
}
```

Cover automatically includes **"powered by" + C&R logo** below the tags when the C&R logo is embedded.

### `divider`
```json
{
  "label": "Section Label",
  "title": "Section <span class='accent-text'>Title</span>",
  "subtitle": "Optional description",
  "bgImage": "bg:design"
}
```

### `content`
```json
{
  "type": "content",
  "bgClass": "surface|deep|gradient|accent-bg",
  "label": "§1 · Label",
  "title": "Headline",
  "body": "Supporting text",
  "blocks": [
    { "type": "p", "text": "Paragraph" },
    { "type": "p-large", "text": "Large paragraph" },
    { "type": "row", "columns": 2, "blocks": [
      { "type": "card-stat", "variant": "accent", "label": "Metric", "value": "99%" },
      { "type": "card-glass", "variant": "blue", "tag": "Feature", "title": "Title", "description": "Desc" }
    ]},
    { "type": "card-clip", "tag": "Tag", "variant": "blue", "title": "Card Title", "items": ["Item 1", "Item 2"] },
    { "type": "card-num", "num": "01", "numColor": "gold", "tag": "Step", "title": "Step Title", "description": "Step description" },
    { "type": "callout", "variant": "lime|blue|red|cyan|yellow", "text": "Callout text" },
    { "type": "checklist", "items": ["Item 1", "Item 2"], "itemColor": "accent" },
    { "type": "tags", "tags": [{ "text": "Tag", "color": "lime" }] },
    { "type": "vs", "bad": { "label": "Won't Work", "title": "Bad approach", "items": ["..."] }, "good": { "label": "Works", "title": "Good approach", "items": ["..."] } },
    { "type": "flow", "steps": [{ "num": "1", "numColor": "gold", "title": "Step", "description": "Desc" }] },
    { "type": "card-glass", "variant": "blue", "tag": "Feature", "title": "Title", "description": "Desc" },
    { "type": "card-bracket", "variant": "gold", "tag": "Boundary", "title": "Title", "items": ["Item 1"] },
    { "type": "card-stat", "variant": "accent", "label": "Metric", "value": "99%", "delta": "+5%", "deltaDir": "up", "sub": "Context" },
    { "type": "card-icon", "variant": "lime", "icon": "&#9889;", "title": "Feature", "description": "Description" },
    { "type": "card-tier", "name": "Plan", "price": "$299", "priceSub": "/mo", "pill": "Popular", "featured": true, "variant": "blue", "features": ["Feature 1"] },
    { "type": "card-table", "variant": "cyan", "columns": ["Col1", "Col2"], "rows": [{ "cells": ["A", "B"] }] },
    { "type": "html", "html": "<div>Raw HTML</div>" }
  ]
}
```

### `grid-cards` / `step-cards`
```json
{
  "type": "grid-cards",
  "columns": 2,
  "label": "Label",
  "title": "Headline",
  "body": "Supporting text",
  "cards": [
    {
      "tag": "Card Tag",
      "variant": "blue|gold|cyan|purple|green",
      "title": "Card Title",
      "description": "Card description (for grid-cards)",
      "items": ["Item 1", "Item 2"],
      "itemColor": "accent",
      "num": "01",
      "numColor": "gold"
    }
  ],
  "callout": { "variant": "lime", "text": "Bottom callout" }
}
```

### `highlight`
```json
{
  "type": "highlight",
  "label": "Key Point",
  "title": "Bold statement with <span style='border-bottom:8px solid var(--base);padding-bottom:4px;'>underlined emphasis</span>",
  "points": ["Supporting point 1", "Supporting point 2"]
}
```

### `vs`
```json
{
  "type": "vs",
  "label": "Comparison",
  "title": "Why X won't work",
  "body": "Context",
  "bad": { "label": "Won't Work", "title": "Bad approach", "items": ["Reason 1", "Reason 2"] },
  "good": { "label": "Works", "title": "Good approach", "items": ["Reason 1", "Reason 2"] }
}
```

### `flow`
```json
{
  "type": "flow",
  "label": "Process",
  "title": "Step-by-step flow",
  "steps": [
    { "num": "1", "numColor": "gold", "title": "Query", "description": "Retrieve data" },
    { "num": "2", "title": "Process", "description": "Transform data", "titleColor": "cyan" }
  ]
}
```

Arrows between steps are vertically centered (`align-self:center` on `.flow-arrow`). All flow steps stretch to equal height (`align-items:stretch` on the pipeline flex container) so boxes are uniform regardless of description length.

### `thank-you`
```json
{
  "type": "thank-you",
  "title": "Thank <span class='accent-text'>You</span>",
  "subtitle": "Project name",
  "date": "Date line",
  "contacts": [
    { "label": "Presented by", "name": "C&R Wise AI" },
    { "label": "For", "name": "Client" }
  ]
}
```

## Color Variants

Cards, tags, and callouts support these color variants:

| Variant | CSS Variable | Use For |
|---------|-------------|---------|
| (default) | `--accent` (#e4fe54) | Primary accent, default state |
| `blue` | `--blue` (#5b9bff) | Technical details, data |
| `gold` | `--gold` (#c8a04d) | Warnings, important milestones |
| `cyan` | `--cyan` (#06b6d4) | Info, secondary technical |
| `purple` | `--accent-purple` (#8b5cf6) | Innovation, AI-specific |
| `green` | `--success` (#22c55e) | Success, completion, verified |
| `red` | `--error` (#ef4444) | Errors, risks, won't-work |

## Background Variants

Set `bgClass` on any slide type:

| Class | Background |
|-------|-----------|
| (default) | Solid `#0a0f1e` |
| `surface` | `#111827` (slightly lighter) |
| `deep` | Radial gradient, top-lit |
| `gradient` | 135° diagonal gradient |
| `accent-bg` | Full `#e4fe54` neon background |

## Navigation

Fixed frosted-pill nav bar — see **Rule 3** in Viewport Architecture for exact CSS.

| Button | Icon | Action |
|--------|------|--------|
| Previous | ← arrow | Go to previous slide |
| Home | 🏠 house SVG | Go to first slide |
| Counter | `1 / 16` | Current position |
| Next | → arrow | Go to next slide |
| Fullscreen | ⛶ | Toggle fullscreen (also `F` key) |

**Keyboard:** Arrow keys, Space (next), F (fullscreen). No "go to last slide" button.

## Cover Slide

The cover includes "powered by" + C&R logo below the tags — muted uppercase text at 14px, logo at 28px height. Automatically rendered when the C&R logo is available.

## Text Formatting

Inline markdown in all text fields:
- `**bold**` → `<strong>bold</strong>`
- `*italic*` → `<em>italic</em>`
- `` `code` `` → `<code>code</code>`
- CSS classes: `<span class='accent-text'>lime</span>`, `<span class='blue-text'>blue</span>`, `<span class='gold-text'>gold</span>`
- HTML is passed through safely in all text fields (content JSON is trusted) — `<em>`, `<strong>`, `<span class='...'>`, inline styles all work

## Common Mistakes

| Mistake | Which rule | Fix |
|---------|-----------|-----|
| Using `deck-dark` or `cobalt` subcommand | — | Both removed. `pave` is the default — just `deck generate` |
| Stacking cards without `row` | — | Always wrap multi-card layouts in `{ "type": "row", "columns": N, "blocks": [...] }` |
| `border-radius` + `border-left` on callouts | — | Banned — generic AI cliché. Use the top accent bar + icon square design |
| `classList.add('')` with empty string | — | Throws DOMException — use conditional checks |
| Too many cards per slide | — | Max 6 cards (3×2 grid); 4 is optimal |
| Overusing `accent-bg` slides | — | One per act maximum; they're accent hits, not standard slides |
| `flex-grow` on content blocks wrapper | — | Breaks vertical centering — never use it inside `center-y` |
| Table columns mismatch | — | Use `repeat(N,1fr)` — never duplicate column definitions |
| Forgetting `--open` flag | — | Add `--open` to immediately preview in browser |
| Not embedding bg images | — | CLI auto-embeds local images as base64; URLs stay as-is |
| Using the wrong source doc | — | Multiple versions often exist — confirm the URL/path with the user |
| Inventing pricing or stats | — | If you can't cite the line in the source, cut it |
| Brand bar inside `.slide-wrapper` | Rule 2, 3 | Must be `position:fixed` at viewport level — otherwise clipped by cover scaling |
| Slide number inside `.slide-wrapper` | Rule 2, 3 | Must be `position:fixed` at viewport level — otherwise clipped by cover scaling |
| Using `Math.min(sx,sy)` for scaling | Rule 1 | Must be `Math.max` (cover mode). Letterboxing is unacceptable. |
| Logo bar without `--clip-top` offset | Rule 4 | `top:60px` will be clipped on wide viewports. Must use `top:calc(60px + var(--clip-top,0px))` |
| New element at `top:0` or `bottom:0` without clip var | Rule 4 | Any slide-absolute element must use `var(--clip-top)` or `var(--clip-bottom)` |
| PAVE logo centered or on the right | Rule 5 | PAVE is always `.brand-left`. Client logo is always `.brand-right`. |
| Slide number in the logo bar | Rule 3, 5 | Slide number is viewport-fixed, not part of the logo bar |

## Sample Deck

`tmp/sample-pave.json` — unified 16-slide deck combining F&A proposal content (6 slides) with card design variations (7 slides), one cover, one divider between sections, and one thank-you.

## Workflow

1. Read the source paper end-to-end (`dropbox_read` for Paper docs)
2. Map sections → slides 1:1, in order
3. `node src/cli/deck.js sample -o tmp/my-deck.json` — generate template
4. Edit JSON with content: cover, slides, cards, callouts
5. `node src/cli/deck.js generate -i tmp/my-deck.json -o tmp/my-deck.html --open` — generate and preview
6. Iterate on JSON content, regenerate until deck is right
7. Ship the single HTML file — no server, no dependencies, opens in any browser
