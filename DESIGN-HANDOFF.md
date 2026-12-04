# Graphite & Copper · SellCenter application handoff

**Scope:** migrate the visual system into the existing application, not the prototype into production. Keep the production router, authentication, authorization, data contracts, mutations, validation, business calculations and telemetry. No new backend, component library or theme selector is required.

| Layer | Adopt | Do not transplant |
|---|---|---|
| Tokens | Merge the semantic roles in `app/globals.css` into the existing dark theme; map existing shadcn utilities to them. Keep the white primary label and darker hover/active colors. | Prototype-wide element selectors, duplicate HEX tables or a new palette per route. Scope changes if existing routes share other themes. |
| Components | Update the existing Button variants, fields, table headers, badges, tabs, menus, dialog/sheet surfaces and focus styles. Use `components/primitives.tsx` as a visual and semantic reference. | Parallel component implementations, native demo menus in place of production keyboard-aware menus, or unreviewed global overrides. |
| Shell | Match sidebar surface, selected rail, header, gutters and compact sizing using the real shell. | `Shell` hash routing, fixture account/workspace or demo environment badge. |
| Pages | Apply grouping, action order and information hierarchy from the five patterns in `DESIGN.md`. | Whole-page replacements that discard URL state, permissions, request lifecycles, localization or real table virtualization. |
| Docs | Keep the gallery as a review reference. Point any production token viewer at the real theme variables. | Gallery miniatures, cover art and library navigation in the working application unless separately requested. |

## Rollout sequence

1. **Baseline.** Capture the five production routes at 1920×1080, 1440×900 and 1280×720, including an error and a detail sheet. Record current keyboard paths and supported actions. Introduce tokens under the existing theme boundary so rollback only changes theme selection or the styling commit.
2. **Shared primitives.** Apply the button, control, surface and typography mappings once. Review default, hover, pressed, focused, invalid and disabled states in isolation and on card/elevated backgrounds. Retain the target app's shadcn APIs and accessible overlay primitives.
3. **Pilot Settings and Resources.** Keep the real save and connection-test handlers, credential masking, plugin validation and server errors. Verify register, edit, cancel and enablement against actual permissions. Only then promote the new shell styling across routes.
4. **Operations and Analytics.** Bind statuses to real job states and retries to existing handlers. Color profit according to the actual signed result, not its label; distinguish series by label and line style as well as hue. Preserve accounting definitions, currencies, time zones and period boundaries.
5. **Data Explorer.** Preserve URL-backed filters, sorting, server pagination, deep links and record authorization. Verify long identifiers, high counts, empty results, focus after closing details, and horizontal table scrolling without page overflow.

## Reference-only data and behavior

`components/operational.tsx` uses a module-level settings object, a masked demo suffix, a mutable plugin array, a simulated connection check, timers and a synthetic journal. `components/data-pages.tsx` generates orders, prices, quantities, periods and trend points locally and filters/sorts arrays. `components/catalog.tsx` uses local specimen controls and messages. These are not APIs, durable storage, money calculations, security controls or production loading strategies. Never transfer tokens, fixtures, fake success notices or timer-based success transitions into live integrations.

## Approval gate per route

Compare the same real dataset before and after. Check hierarchy, full labels and primary action at all three desktop sizes; navigate with only the keyboard; inspect menus, empty lists, failures, disabled actions and overlays. Measure contrast on the rendered surface, including hover: 4.5:1 normal text, 3:1 large text and required non-text indicators. Confirm production requests and outcomes are unchanged. Roll back the route's style/composition changes independently if behavior regresses.
