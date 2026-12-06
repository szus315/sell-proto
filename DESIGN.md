# SellCenter Design System v1.0 · Graphite & Copper

A compact Russian-language desktop workspace for marketplace operators. Start with the business question, not the component: what needs attention, which record is it, and what can the operator do next? Use neutral surfaces and typography for most distinctions. Copper indicates intent; green, amber and red describe outcomes.

## Tokens and contrast

`app/globals.css` is the source of truth. Tailwind maps its theme utilities onto these variables. The Foundations swatches use `var()` and display the token names and their resolved values from the document root, not a separate palette.

| Role | CSS variable | Value |
|---|---|---|
| Canvas | `--background` | #101112 |
| Persistent chrome | `--sidebar` | #151719 |
| Content group | `--card` | #1C1F22 |
| Table header, menu, dialog, sheet | `--elevated` | #24282D |
| Quiet fill | `--muted` | #282C31 |
| Surface boundary | `--border` | #34383E |
| Headings, values, entered text | `--foreground` | #F4F4F5 |
| Descriptions, column headings | `--sub` | #A1A7B0 |
| Low-emphasis metadata | `--muted-foreground` | #858B94 |
| Primary action | `--primary` | #B85C20 |
| Primary action label | `--primary-foreground` | #FFFFFF |
| Focus, links, active navigation and tabs | `--copper` | #E99A58 |
| Selected control or navigation | `--selected` | #35271E |
| Completed / profit | `--success` | #63C69A |
| Pending / running | `--warning` | #E5B765 |
| Failure / loss | `--error` | #F08080 |

**Derived roles:** `--secondary` is elevated; `--focus` is copper; `--primary-hover` and `--primary-active` mix 10% and 20% canvas into primary. `--disabled` is muted. `--control-border` mixes 82% muted text with border so field outlines remain visible. `--selected-border` mixes 34% copper with border. `--line` is 77% border over card; `--sketch` is 55% secondary text over border for decorative miniatures. `--shadow` and `--backdrop` are canvas at 70% and 78% opacity. `--chart-1` is copper and `--chart-2` is success.

**Contrast decisions:** White on primary is 4.58:1; the regular foreground would be 4.16:1. Darken the fill on hover rather than brightening the entire button. Muted text on card is 4.82:1 but only 4.09:1 on muted fill: use secondary text there (5.80:1). Selected copper text on selected surface is 6.32:1. Do not use primary fill as a small-text link color. Require 4.5:1 for normal text, 3:1 for large text and essential control indicators. Decorative dividers are not control outlines.

## Geometry and typography

Geist Sans with tabular numerals; monospace for source keys, timestamps, IDs and gallery annotations. Page title 24/600, section 16/600, body 14, table/field text 13, supporting text 12–13. Small badges and library annotations are exceptions. The larger cover heading belongs only to the gallery. Use 8–12px inline gaps, 16–24px between related groups, 20px panel padding. Controls are normally 32–36px, with smaller secondary row actions. Use 6–8px control corners, 9–10px content corners and 4px status corners.

## Shell and navigation

A sticky 224px sidebar contains workspace identity, business navigation, the library link and operator account. A 63px graphite header provides the sidebar toggle, breadcrumb and demo environment. Active destinations pair a copper rail with a tinted surface and heavier text. Main content is fluid, with 32px horizontal padding at standard desktop widths. A page header leads with title and description, then an optional action. A divider separates the header from work; never put pattern numbers on business pages.

The wide layout expands sidebar and gutters from 1750px. At 1150px gutters narrow; at 900px navigation becomes an icon rail, the gallery becomes two columns and charts stack. At 620px page actions wrap below titles and the gallery uses one column. Toolbars wrap and tables scroll inside their panels, not the document. Vertical scrolling at 720px height is expected.

## Components and states

- **Actions:** one filled commit or create action for the task. Outline for test/re-run/filters, ghost for sorting, close or details. Use a restrained red destructive treatment only when the action destroys data. Keep disabled actions distinct from selected controls.
- **Forms:** persistent labels, inset 34px inputs and selects, masked token placeholder, helper text and a subdued read-only derived URL. Group related fields with section headings. Settings ends with Save first, Test second and a live status message.
- **Tables:** elevated header, 12px secondary labels, 13px rows, typographic emphasis in the identity column, typically 50px row height; allow wrapping rather than clipping. Use the final column for actions, with visible focus and named icon controls. Keep counts beside section titles.
- **Feedback:** compact labeled status pills pair a dot with text. An operational timeout exposes its reason and retry action in a sheet. Resource validation uses an inline alert. The catalog shows spinner + loading text and a labeled empty state; empty search results retain controls and suggest adjusting filters. Reduced-motion preferences stop the spinner animation.
- **Overlays:** native modal dialog or right-hand sheet, elevated surface and dark scrim. Use a visible title and named close control; native focus containment and Escape remain intact. Menus use short verb labels on an elevated surface.
- **Charts:** primary revenue line in copper, profit in dashed green for this positive-profit dataset. Legend, axes, tooltip and accompanying numeric table provide context. Expense bars are neutral. In the metric strip only net profit gets signed emphasis: positive green, negative red, zero neutral. Sales, volume, margin and ordinary prices remain neutral.

## Five canonical patterns

| Pattern | Composition and priority | Implementation |
|---|---|---|
| Settings · `#settings` | Narrow Windmill form → connection → credentials and timeout → save/test → feedback | `components/operational.tsx` |
| Resources · `#resources` | Header registration action → registry count → resource identity, capability, technical keys, enablement and row menu → creation dialog or configuration sheet | `components/operational.tsx` |
| Operations · `#operations` | Overview/journal tabs → period → four compact counts → source table with status, last run, launch and error details | `components/operational.tsx` |
| Analytics · `#analytics` | Product and period → revenue and signed profit → trend and expense mix → unit economics detail | `components/data-pages.tsx` |
| Data Explorer · `#orders` | Search and filters → count and chronological sort → order table → pagination → record sheet | `components/data-pages.tsx` |

## Source map and anti-patterns

`app/layout.tsx`: Geist and browser theme. `components/shell.tsx`: navigation, header and fixture-only hash routing. `components/primitives.tsx`: shared page title, resource identity, status, tabs, period, metrics, table, menu and overlays. `components/ui/button.tsx` and `components/ui/chart.tsx`: shadcn primitives. `components/catalog.tsx`: live Foundations and Components specimens. `components/patterns.tsx`: library-only miniatures and links.

Avoid brown content surfaces, page-specific palettes, colored financial values without semantic meaning, gradients, glass effects, oversized dashboard tiles, technical eyebrows on business screens, placeholder-only labels and unexplained icon-only actions. Do not copy the demo's records or simulated operations into production. See `DESIGN-HANDOFF.md`.


## Analytical workspace · Graphite & Copper

Use the product Promotion workspace as the visual reference. Charts and their contextual sidebar form one continuous surface: `--card` background, one 1px `--line` outer border, 9px outer radius, no gap between columns, and no separate inner cards or rounded corners. A single 1px `--line` divider separates chart and sidebar.

Sidebar headings use 12px medium foreground text, 8px vertical / 12px horizontal padding and a bottom divider. Chart toolbars use 12px padding and thin dividers. Compact granularity/mode controls use 10px text, 4px × 8px padding and 4px corners; no enclosing control frame, active `--selected` surface with `--copper` text. Preserve existing labels, options and interactions.

Retain contextual placement and widths: competitor products on the right, search phrases on the left, promotion campaigns on the right. Do not force identical sidebar widths. Fill the available height; lists, charts and matrices retain independent internal scrolling, with thin `--border` scrollbars and overscroll containment. Existing narrow/short-screen stacking uses a horizontal divider instead of a vertical one.

Reusable styles live in `src/components/analytical-workspace.css`; keep the existing components and avoid a universal workspace abstraction. This pattern affects visual framing only, not KPI, chart calculations, series selection, or programmatic section navigation.
