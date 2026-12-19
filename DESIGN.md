# DESIGN.md — Fretwise

> Shared source of interface values. Read this whole file before UI work.
> Use values by role or token name. Add a missing role here and in the code tokens together.
> Do not introduce undocumented interface values.

Updated: 2026-12-19

## Direction

- **Concept:** A practice bench: the instrument, the pulse, and the written music stay in front of the player, and the controls sit beside them like hardware on a desk.
- **Qualities:** Instrument-first, quiet surfaces, precise labels.
- **Avoid:** Dashboard card grids, tracked uppercase section labels, pill controls used as decoration.
- **Motion:** Short state feedback only. A selected control changes fill. Playback state changes immediately. No ambient motion.
- **Signature details:** The fretboard wood and the beat display are the only expressive surfaces. Everything else stays flat and quiet.
- **Pool effects:** none.

## Code tokens

| Platform | File | Naming |
| --- | --- | --- |
| Web | `web/src/index.css` | `--bg`, `--text`, `--accent`, `--radius-md`, `--space-2`, `--motion-fast` |
| Shared controls | `web/src/ui/controls.css` | `.ui-btn`, `.ui-tab`, `.ui-field`, `.ui-panel` |
| Web shell | `web/src/layout/shell.css` | `--header-h`, `--sidebar-w`, `--tab-h` |
| Fretboard | `web/src/modules/fretboard-module/fretboard.css` | `--note-root`, `--note-third`, `--wood-edge` |

Units: CSS pixels. Root font size is 16px, with user text-size settings of 18px and 20px.

## Fonts

| Role | Family | Fallback | Weights | Loading | Notes |
| --- | --- | --- | --- | --- | --- |
| UI / text | DM Sans | system-ui, sans-serif | 400, 500, 600, 700 | Google Fonts | Interface face |
| Brand / lesson titles | Fraunces | Georgia, serif | 500, 600, 700 | Google Fonts | Brand and theory lesson titles only |
| Mono / numerals | ui-monospace | SF Mono, Menlo, monospace | 400 | System | Code and numeric readouts |

No other families. Use tabular numerals for comparisons.

## Type scale

| Role | Size | Line height | Weight | Tracking | Usage |
| --- | --- | --- | --- | --- | --- |
| h1 | 1.45rem | 1.2 | 650 | -0.02em | Rare page titles; most tool pages omit a page heading |
| h2 | 1.12rem | 1.25 | 650 | -0.02em | Section titles |
| h3 | 0.98rem | 1.25 | 650 | -0.02em | Nested titles |
| body | 16px | 1.45 | 400 | -0.01em | Main text |
| small | 0.82–0.85rem | 1.35 | 400–650 | 0 | Secondary text, crumbs, card meta |
| label | 0.78rem | 1.2 | 650 | 0 | Sentence-case labels |

## Color

| Role | Token | Light | Dark | Usage |
| --- | --- | --- | --- | --- |
| canvas | `--bg` | `#f5f7f8` | `#101418` | App background |
| surface | `--bg-elevated` | `#ffffff` | `#181e24` | Panels |
| muted surface | `--bg-muted` | `#e7ecef` | `#202830` | Hover, quiet fills |
| text | `--text` | `#17212b` | `#e8edf2` | Main text |
| text muted | `--text-muted` | `#526070` | `#98a5b3` | Secondary text |
| border | `--border` | `#dde3e8` | `#303a44` | Hairline |
| border strong | `--border-strong` | `#c5ced6` | `#44515d` | Stronger divider |
| action | `--accent` | `#0f766e` | `#2dd4bf` | Primary action, current nav |
| action hover | `--accent-hover` | `#115e59` | `#5eead4` | Hover on action |
| action soft | `--accent-soft` | `#e2f2ef` | `#173b39` | Selected fill |
| on action | `--on-accent` | `#ffffff` | `#042f2e` | Text on action |
| success | `--success` | `#15803d` | `#4ade80` | Correct |
| warning | `--warning` | `#b45309` | `#fbbf24` | Caution |
| danger | `--danger` | `#b91c1c` | `#f87171` | Error |

Fretboard note roles:

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| root | `--note-root` | `#e8b23a` | Root notes |
| third | `--note-third` | `#5fbfb0` | Thirds |
| fifth | `--note-fifth` | `#f3ebe0` | Fifths |
| seventh | `--note-seventh` | `#e89a7a` | Sevenths |
| other | `--note-other` | `#d9cfc0` | Other scale tones |
| note ink | `--note-ink` | `#1c120c` | Text on note dots |

Triad diagrams use the same note roles. State never relies on color alone. Note dots also carry a name or degree.

Muted text `#526070` on canvas `#f5f7f8` is above 4.5:1.

## Spacing

Closed scale: 4, 8, 12, 16, 24, 32, 48. Tokens: `--space-1` through `--space-6`.

- Within a control group: 8px
- Between groups: 16px
- Page padding: 16px
- Header height: 48px
- Sidebar width: 228px
- Mobile tab bar: 58px

## Radii

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| control | `--radius-sm` | 6px | Buttons, fields, tabs |
| panel | `--radius-md` | 8px | Grouped controls |
| instrument | `--radius-md` | 8px | Fretboard frame |
| pill | 999px | 999px | Only note dots and status dots |

## Borders and depth

- Hairline: 1px `--border`
- `--shadow-sm` and `--shadow-md` exist. Prefer borders over shadows.
- Fretboard wood, strings, and inlays may keep material shading. That is instrument drawing, not UI decoration.

## Components

Shared controls live in `web/src/ui/`:

- Button: min-height 36px, radius 6px, 1px border. Primary uses `--accent`.
- Tab: same height and radius as a button. Selected state uses `--accent-soft` plus text.
- Field: labeled native select or input, full width inside the group.
- Panel: 1px border, radius 8px, elevated surface.

Same selected state everywhere. Module chips map onto `.ui-tab` or the same selected fill.

## Layout

- Desktop from 1024px: sidebar plus main column
- Below 1024px: top bar plus bottom tabs
- Tool pages start with the task controls, then the musical surface
- On fretboard pages, the neck is visible in the first desktop viewport at 1280×800
- Primary playback actions stay in that first viewport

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

- `--motion-fast`: 120ms for hover and selection
- No looping decoration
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
