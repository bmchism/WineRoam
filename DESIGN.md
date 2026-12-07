# Roam Spirits design system — "Print Shop"

Applies to all five spirit apps (Tequila, Wine, Bourbon, Gin, Scotch) and the hub.
Source of truth: `web/src/design/` in TequilaTastiing, copied to the other apps by `scripts/sync-design.sh`.
Never edit the copies in other repos. Never hard-code a colour, size, radius, shadow or duration in a page: use a token.

## 1. Idea
A risograph poster for a tasting night: flat colour, thick navy ink outlines, hard offset shadows, buttons that
stamp down when pressed. Ease of use wins over decoration: one main action per screen, big targets, plain words.
Each spirit keeps the same ink, paper and shapes and swaps only its primary + accents.

## 2. Tokens (all in `web/src/design/tokens.css`)
Set `<html data-spirit="tequila|bourbon|wine|gin|scotch">`.

### Neutrals (shared)
| Token | Value | Use |
|---|---|---|
| `--paper` | #FFF3DC | page background |
| `--surface` | #FFFFFF | cards, fields, nav |
| `--ink` | #0F1B5C | text, borders, shadows (14.3:1 on paper) |
| `--ink-soft` | #2B3880 | secondary text |
| `--muted` | #4F5A8F | hints, captions (6.0:1 on paper) |
| `--line` | #D9D0BC | dividers only, never the only boundary of a control |

### Spirit colours (1 primary + 2 accents each)
| Spirit | `--primary` | text on primary | `--accent-1` | `--accent-2` |
|---|---|---|---|---|
| tequila | #FF5A1F | ink (5.1) | #2B4EFF | #FFD84A |
| bourbon | #FFB000 | ink (8.6) | #D7263D | #0B7A75 |
| wine | #D81B5B | white (5.0) | #FF8FB8 | #FFD84A |
| gin | #2B4EFF | white (5.8) | #B8F23A | #FF8FB8 |
| scotch | #0B7A75 | white (5.2) | #FF6A3D | #FFD84A |

Rules: primary and accent colours are fills, never text on paper (use ink). Text on a fill uses the listed
pair or ink (accents: ink only). Every control also has a 2.5px ink outline so it never relies on fill contrast.

### Status
`--success` #0E7A45, `--warning` #FFC62E (fill, ink text) / `--warning-text` #8A5300, `--error` #C62828.
Always pair colour with an icon and words.

### Type
Display: **Archivo Black** (headings, buttons, numbers). Body: **Archivo** 400/600/700. Self-host the woff2 files, no Google request.
Scale (rem, mobile → ≥768px): `--t-display` 2.5→4.5, `--t-h1` 2.1→3, `--t-h2` 1.6→2.1, `--t-h3` 1.25, `--t-body` 1,
`--t-small` .875, `--t-tiny` .75 (minimum). Line height 1.05 display, 1.5 body. Headings uppercase only for h1 and section titles.
Body measure ≤ 65ch. Respect user font-size: all sizes in rem.

### Space, radius, shadow, motion
- Space: `--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 24, `--s-6` 32, `--s-7` 48, `--s-8` 72 (px).
- Radius: `--r-sm` 8 (fields, chips), `--r` 12 (cards, buttons), `--r-lg` 14 (hero, sheets), `--r-pill` 999.
- Border: `--bw` 2.5px solid `--ink`.
- Shadow: `--sh` 4px 4px 0 ink, `--sh-lg` 6px 6px 0 ink, `--sh-0` none (pressed).
- Motion: `--dur-1` 100ms (press), `--dur-2` 180ms (hover, toggles), `--dur-3` 320ms (sheets, page); `--ease` cubic-bezier(.2,.8,.2,1).
  Press = translate(4px,4px) + shadow to 0. Hover = translate(-2px,-2px) + `--sh-lg`. One signature motion per page at most.
  Under `prefers-reduced-motion: reduce`: no transforms, no loops, durations 0.01ms, confetti off.
- Targets: ≥ 44×44 px. Focus ring: 3px `--accent-1` outline + 3px offset, never removed.

## 3. Components (`web/src/design/` → used by every page)
All styles live in `components.css`; React wrappers in `ui/`. Pages compose these and add no visual CSS.

| Component | File | Notes |
|---|---|---|
| `AppShell` | ui/AppShell.tsx | header + page + nav + footer, skip link, safe-area padding |
| `Header` / `Wordmark` | ui/Header.tsx | back button, title, optional action |
| `Nav` | ui/Nav.tsx | bottom bar < 768px, top bar ≥ 768px, same 5 links |
| `Footer` | ui/Footer.tsx | legal links, responsibility line |
| `Button` | ui/Button.tsx | variants `primary`, `secondary`, `danger`; sizes `md`, `lg`; `loading`, `disabled`; exactly one `primary` per screen |
| `Card` | ui/Card.tsx | `tone` neutral/primary/accent-1/accent-2/ink; `interactive` adds hover and press |
| `Field` | ui/Field.tsx | visible `<label>`, hint, error (aria-describedby), input/textarea/select/toggle/segmented |
| `Chip` | ui/Chip.tsx | filter, tag, status |
| `Modal` / `Sheet` | ui/Modal.tsx | focus trap, Esc closes, returns focus |
| `Table` | ui/Table.tsx | responsive: stacks to cards under 640px |
| `Alert` / `Toast` | ui/Alert.tsx | info, success, warning, error with icon + text |
| `EmptyState` / `Skeleton` | ui/States.tsx | every list has an empty and a loading state |
| `Icon` | ui/Icon.tsx | one SVG set; no emoji as icons |

## 4. State checklist (every interactive element)
default · hover · focus-visible · pressed · disabled · loading · error · success. Lists also need empty and loading.
Feedback within 100ms of any tap.

## 5. Accessibility (WCAG 2.2 AA)
Contrast ≥ 4.5:1 text, ≥ 3:1 UI. Every input has a visible `<label>`. All actions are `<button>` or `<a>`.
Visible focus. Zoom allowed (remove `user-scalable=no`). Target size ≥ 24px minimum, aim 44. Dragging has a button alternative.
Never convey state by colour alone. Headings in order. Landmarks: header, nav, main, footer.

## 6. Usage rules
1. One main action per screen (one `primary` Button).
2. Colour comes from tokens only. A hex value in a `.tsx` or page CSS is a bug.
3. No inline `style={{}}` for visuals (layout-only dynamic values like widths are allowed).
4. New UI = reuse a component; if none fits, extend `components.css` here first, then sync.
5. Copy: sentence case, active verbs, say what happens ("Start a tasting"), errors say how to fix.
6. Per-spirit differences are limited to `data-spirit` tokens and copy in `lib/spirit.ts`.
