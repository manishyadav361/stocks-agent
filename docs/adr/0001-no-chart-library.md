# ADR 0001: Draw charts with inline SVG, no chart library

**Status:** Accepted

## Context
The stock page needs one price line chart with range buttons, and the listing needs small sparklines. Chart libraries are large, and the feature needs only line paths.

## Decision
Build both charts as SVG paths from pure geometry functions (`features/stock-detail/utils/chart-geometry.ts`, `features/listing/components/Sparkline.tsx`). Add no charting dependency.

## Consequences
- No bundle cost and no dependency to maintain.
- No axes, tooltips or zoom. Add a library only if those become requirements.
- The sparkline's point-mapping logic is duplicated with the chart's. Move it to `lib/` when a third feature needs it, per `architecture.md`.
