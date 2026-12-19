# DESIGN.md — Fretwise

> Shared source of interface values. Read this whole file before UI work.
> Use values by role or token name. Add a missing role here and in the code tokens together.
> Do not introduce undocumented interface values.
>
> Status: audit draft. Current code tokens are recorded below. Proposed visual changes wait for approval. Do not restyle the app from the proposal until that approval.

Updated: 2026-12-19

## Direction

- **Concept:** A practice bench: the instrument, the pulse, and the written music stay in front of the player, and the controls sit beside them like hardware on a desk.
- **Qualities:** Instrument-first, quiet surfaces, precise labels.
- **Avoid:** Dashboard card grids, tracked uppercase section labels, pill controls used as decoration.
- **Motion:** Short state feedback only. A selected control changes fill. Playback state changes immediately. No ambient motion.
- **Signature details:** The fretboard wood and the beat display are the only expressive surfaces. Everything else stays flat and quiet.
- **Pool effects:** none.

This direction is a proposal. The live app still uses the current tokens and module styles.

## Code tokens

| Platform | File | Naming |
| --- | --- | --- |
| Web | `web/src/index.css` | `--bg`, `--text`, `--accent`, `--radius-md` |
| Web shell | `web/src/layout/shell.css` | `--header-h`, `--sidebar-w`, `--tab-h` |
| Fretboard | `web/src/modules/fretboard-module/fretboard.css` | `--note-root`, `--note-third`, `--wood-edge` |

Units: CSS pixels. Root font size is 16px, with user text-size settings of 18px and 20px.

## Fonts

| Role | Family | Fallback | Weights | Loading | Notes |
| --- | --- | --- | --- | --- | --- |
| UI / text | DM Sans | system-ui, sans-serif | 400, 500, 600, 700 | Google Fonts | Current interface face |
| Brand / lesson titles | Fraunces | Georgia, serif | 500, 600, 700 | Google Fonts | Brand and theory lesson titles only |
| Mono / numerals | ui-monospace | SF Mono, Menlo, monospace | 400 | System | Code and numeric readouts |

No other families. Use tabular numerals for comparisons. A later type review may replace DM Sans; do not swap it without approval.

## Type scale

Current rendered roles, not yet a closed token set:

| Role | Size | Line height | Weight | Tracking | Usage |
| --- | --- | --- | --- | --- | --- |
| h1 | 1.45rem | 1.2 | 650 | -0.02em | Rare page titles; most tool pages omit a page heading |
| h2 | 1.12rem | 1.25 | 650 | -0.02em | Section titles |
| h3 | 0.98rem | 1.25 | 650 | -0.02em | Nested titles |
| body | 16px | 1.45 | 400 | -0.01em | Main text |
| small | 0.82–0.85rem | 1.35 | 400–650 | 0 | Secondary text, crumbs, card meta |
| label | 0.75–0.78rem | 1.2 | 650–750 | 0.05–0.08em | Current uppercase labels; proposed replacement is sentence case at 0.78rem |

## Color

| Role | Token | Light | Dark | Usage |
| --- | --- | --- | --- | --- |
| canvas | `--bg` | `#f5f7f8` | `#101418` | App background |
| surface | `--bg-elevated` | `#ffffff` | `#181e24` | Panels |
| muted surface | `--bg-muted` | `#e7ecef` | `#202830` | Hover, quiet fills |
| text | `--text` | `#17212b` | `#e8edf2` | Main text |
| text muted | `--text-muted` | `#64748b` | `#98a5b3` | Secondary text |
| border | `--border` | `#dde3e8` | `#303a44` | Hairline |
| border strong | `--border-strong` | `#c5ced6` | `#44515d` | Stronger divider |
| action | `--accent` | `#0f766e` | `#2dd4bf` | Primary action, current nav |
| action hover | `--accent-hover` | `#115e59` | `#5eead4` | Hover on action |
| action soft | `--accent-soft` | `#e2f2ef` | `#173b39` | Selected fill |
| on action | `--on-accent` | `#ffffff` | `#042f2e` | Text on action |
| success | `--success` | `#15803d` | `#4ade80` | Correct |
| warning | `--warning` | `#b45309` | `#fbbf24` | Caution |
| danger | `--danger` | `#b91c1c` | `#f87171` | Error |

Fretboard note roles, current:

| Role | Value | Usage |
| --- | --- | --- |
| root | `#e8b23a` | Root notes |
| third | `#5fbfb0` | Thirds |
| fifth | `#f3ebe0` | Fifths |
| seventh | `#e89a7a` | Sevenths |
| other | `#d9cfc0` | Other scale tones |
| note ink | `#1c120c` | Text on note dots |

Triad diagrams currently use a separate set: root `#d97706`, third `#0f766e`, fifth `#64748b`. That split is a discrepancy.

State never relies on color alone. Note dots also carry a name or degree.

## Spacing

Current practice is informal. Common gaps: 4, 6, 8, 10, 12, 16, 22px. Proposed closed scale after approval: 4, 8, 12, 16, 24, 32, 48.

- Within a control group: 8px
- Between groups: 16px
- Page padding: 16px
- Header height: 48px
- Sidebar width: 228px
- Mobile tab bar: 58px

## Radii

Current tokens: 6px, 8px, 10px. Modules also use 12px, 14px, 16px, and 999px pills.

Proposed after approval:

| Role | Value | Usage |
| --- | --- | --- |
| control | 6px | Buttons, fields, tabs |
| panel | 8px | Grouped controls |
| instrument | 8px | Fretboard frame |
| pill | 999px | Only note dots and status dots, not ordinary buttons |

## Borders and depth

- Hairline: 1px `--border`
- `--shadow-sm` and `--shadow-md` exist. Prefer borders over shadows.
- Fretboard wood, strings, and inlays may keep material shading. That is instrument drawing, not UI decoration.

## Components

Current, not yet unified:

- Shell buttons: min-height 36px, radius 6px, 1px border
- Module tabs and chips: often pills or 6–8px radii, selected state uses `--accent-soft`
- Fields: native selects, full width inside labeled groups
- Cards: 1px border, radius 8px, white or elevated surface

Proposed shared controls after approval: one button, one tab, one field, one panel. Same selected state everywhere.

## Layout

- Desktop from 1024px: sidebar plus main column
- Below 1024px: top bar plus bottom tabs
- Tool pages start with the task controls, then the musical surface
- Proposed rule: on fretboard pages, the neck is visible in the first desktop viewport at 1280×800

## Fretboard

- High string at the top
- Note dots show name, degree, or both
- Root, third, fifth, and seventh stay distinguishable by color and label
- Horizontal scroll is allowed when the neck is wider than the column
- One shared fretboard component; modules do not draw a second neck unless the existing board cannot show the required shape

## Responsive

Check 390×844, 768×1024, 1280×800, and 1440×900. Also check 150% text size. Primary actions stay reachable. The fretboard may scroll sideways; the page itself should not.

## Interaction

- Visible focus uses `--focus`
- Selected tabs and nav items use fill plus text, not color alone
- Disabled controls stay visible and inert
- Keyboard users can reach every control

## Motion

- No required motion tokens exist yet
- Proposed: 120ms for hover and selection, no looping decoration
- Reduced motion: instant state changes, feedback still visible

## Voice and copy

- Name the control and the musical fact
- Do not repeat a heading in a subtitle
- Keep instructions that change what the player should do
- Lesson text may explain; tool chrome should not narrate the page

## Prohibitions

- Dashboard statistic tiles that invent progress
- Uppercase tracked labels as the default section style
- A new card around every group
- Gradients, glows, and decorative badges on tool chrome
- Emoji as interface icons
- A second fretboard implementation

## Future module workflow

1. Understand the feature and the existing architecture.
2. Design the page layout, hierarchy, and leading musical surface before coding.
3. Implement with the tokens and components in this file.
4. Inspect the running app at the responsive sizes above.
5. Refine spacing, type, responsiveness, and interaction states.

## Remaining issues

These stay open until a visual pass is approved.

| Priority | Issue | Where |
| --- | --- | --- |
| High | Neck starts below the first viewport | Fretboard Explorer: desktop y=845 at 1280×800; tablet y=964 at 768×1024; mobile y=1223 at 390×844 |
| High | Primary playback action is below the fold | Metronome Start; Funk Play at y=920 on desktop |
| High | Muted text on canvas is 4.43:1 | `--text-muted` `#64748b` on `--bg` `#f5f7f8` |
| Medium | Dashboard is a card grid with tracked uppercase headings | `/` |
| Medium | Two note-color languages | Fretboard gold/teal/cream/coral vs triads orange/teal/slate |
| Medium | Control language is not shared | Pills on fretboard and metronome; rectangular buttons on arpeggios and ear |
| Medium | Nested cards and repeated labels | Triad inversion cards; funk stage card; metronome nested panels |
| Medium | Duplicate lesson meta | Theory lesson shows prerequisites and next twice |
| Low | Helper copy that restates the control | Fretboard thirds help; metronome BPM sentence; arpeggio explorer narration |
| Low | Unused `site-header.css` | Layout leftover |
| Low | Ear tabs wrap to a second row | Ten exercise tabs at 1280px |

## Discrepancies

| Rule | Scope | Reason | Source |
| --- | --- | --- | --- |
| Radius tokens are 6/8/10 | Fretboard, metronome, trainer, triads | Older module CSS still uses 12, 14, 16, and pills | Live CSS |
| One note-color system | Triads vs fretboard | Triad diagrams use a separate palette | `triad-explorer.css`, `fretboard.css` |
| Spacing scale | Whole app | Gaps of 6, 10, and 22px sit outside a 4/8 scale | Module CSS |
| Uppercase labels | Dashboard, fretboard, theory, funk, ear, triads | Section labels use tracked capitals | Module CSS |
| Muted text contrast | Canvas | `#64748b` on `#f5f7f8` is 4.43:1 | Measured from tokens |
| Unused header stylesheet | `site-header.css` | Leftover from the previous shell | Layout files |
| DESIGN.md vs code | Whole app | This file records current values and a proposal; code has not been changed | This audit |
