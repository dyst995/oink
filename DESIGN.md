# DESIGN.md — Fretwise

> Shared source of interface values. Read this whole file before UI work.
> Use values by role or token name. Add a missing role here and in the code tokens together.
> Do not introduce undocumented interface values.

Updated: 2026-12-20

## Direction

- **Concept:** A guitar workshop bench: warm paper, walnut, and brass hardware. The neck, pulse, and written music stay in front; controls feel like switches a player can hit without looking.
- **Qualities:** Instrument-first, warm surfaces, large practical controls, precise labels.
- **Avoid:** Gray SaaS card grids, tracked uppercase section labels, tiny chip buttons, teal product chrome.
- **Motion:** Short state feedback only. A pressed control drops 1px. Playback state changes immediately. No ambient motion.
- **Signature details:** The fretboard wood and the beat display are the expressive surfaces. Brass action color marks the next useful move.
- **Pool effects:** none.

## Code tokens

| Platform | File | Naming |
| --- | --- | --- |
| Web | `web/src/index.css` | `--bg`, `--text`, `--accent`, `--radius-md`, `--space-2`, `--motion-fast`, `--control-h` |
| Shared controls | `web/src/ui/controls.css` | `.ui-btn`, `.ui-tab`, `.ui-field`, `.ui-panel` |
| Web shell | `web/src/layout/shell.css` | `--header-h`, `--sidebar-w`, `--tab-h` |
| Fretboard | `web/src/modules/fretboard-module/fretboard.css` | `--note-root`, `--note-third`, `--wood-edge` |

Units: CSS pixels. Root font size is 16px, with user text-size settings of 18px and 20px.

## Fonts

| Role | Family | Fallback | Weights | Loading | Notes |
| --- | --- | --- | --- | --- | --- |
| UI / text | IBM Plex Sans | system-ui, sans-serif | 400, 500, 600, 700 | Google Fonts | Interface face |
| Brand / lesson titles | Literata | Georgia, serif | 500, 600, 700 | Google Fonts | Brand and theory lesson titles only |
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
| canvas | `--bg` | `#f3eee4` | `#161310` | App background |
| surface | `--bg-elevated` | `#fbf7f0` | `#221c18` | Panels |
| muted surface | `--bg-muted` | `#e7dfd2` | `#2c241e` | Hover, quiet fills |
| text | `--text` | `#1f1812` | `#f0e7db` | Main text |
| text muted | `--text-muted` | `#5a4c40` | `#c0b09f` | Secondary text |
| border | `--border` | `#d5cbbd` | `#3d332b` | Hairline |
| border strong | `--border-strong` | `#b9ad9d` | `#56483c` | Stronger divider |
| action | `--accent` | `#8f3f12` | `#e0a15a` | Primary action, current nav |
| action hover | `--accent-hover` | `#73310c` | `#f0bc7a` | Hover on action |
| action soft | `--accent-soft` | `#f3e0cc` | `#3a2a1c` | Selected fill |
| on action | `--on-accent` | `#fff8f1` | `#1a120c` | Text on action |
| success | `--success` | `#2f6b3a` | `#7dce8a` | Correct |
| warning | `--warning` | `#9a4d0f` | `#f0b45a` | Caution |
| danger | `--danger` | `#9f2d2d` | `#f08a8a` | Error |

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

Muted text `#5a4c40` on canvas `#f3eee4` is above 4.5:1.

## Spacing

Closed scale: 4, 8, 12, 16, 24, 32, 48. Tokens: `--space-1` through `--space-6`.

- Within a control group: 8px
- Between groups: 16px
- Page padding: 16px
- Header height: 52px
- Sidebar width: 228px
- Mobile tab bar: 62px
- Control height: 44px (`--control-h`)

## Radii

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| control | `--radius-sm` | 8px | Buttons, fields, tabs |
| panel | `--radius-md` | 10px | Grouped controls |
| instrument | `--radius-md` | 10px | Fretboard frame |
| pill | 999px | 999px | Only note dots and status dots |

## Borders and depth

- Hairline: 1px `--border`
- `--shadow-sm` and `--shadow-md` exist. Prefer borders over shadows.
- Fretboard wood, strings, and inlays may keep material shading. That is instrument drawing, not UI decoration.

## Components

Shared controls live in `web/src/ui/`:

- Button: min-height 44px, radius 8px, 1px border. Primary uses `--accent`. Pressed state translates 1px down.
- Tab: same height and radius as a button. Selected state uses `--accent-soft` plus text.
- Field: labeled native select or input, full width inside the group, 44px tall.
- Panel: 1px border, radius 10px, elevated surface.

Same selected state everywhere. Module chips map onto `.ui-tab` or the same selected fill.

## Layout

- Desktop from 1024px: sidebar plus main column
- Below 1024px: top bar plus bottom tabs
- Dashboard starts with resume and today’s practice, then large tool buttons grouped by neck and practice
- Tool pages start with the task controls, then the musical surface
- On fretboard pages, the neck is visible in the first desktop viewport at 1280×800
- Primary playback actions stay in that first viewport and use the primary button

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
- Hit targets are at least 44px tall

## Motion

- `--motion-fast`: 120ms for hover and selection
- Pressed buttons translate 1px down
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
