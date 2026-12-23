# Uptime Bars

Ninety days of status bars with a gliding per-day tooltip and incident detail.

```bash
npx shadcn@latest add weareparagon/baseford-ui/uptime-bars
```

Source: [components/ui/uptime-bars.tsx](../components/ui/uptime-bars.tsx)

## Usage

```tsx
import { UptimeBars } from "@/components/ui/uptime-bars";

<UptimeBars
  label="Cooling"
  days={[
    { date: "2026-11-22" },
    { date: "2026-11-23", degraded: 6, incidents: [{ title: "Row F inlet sensor dropped out", minutes: 6 }] },
  ]}
/>
```

## Props

### UptimeBars

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `days` (required) | `UptimeDay[]` |  | Oldest first; the last entry is today. { date, downtime?, degraded?, uptime?, status?, incidents? }. Missing days before the first are drawn as no data. |
| `label` (required) | `string` |  | The service being tracked. Its name, and the strip's accessible name. |
| `current` | `"up" \| "degraded" \| "down" \| "none"` |  | Status in the header. Defaults to today's. |
| `maxDays` | `number` | `90` | Most days shown. Narrow containers step down to 60, then 30, so bars never get too thin to point at. |
| `minBarWidth` | `number` | `3` | Narrowest a bar may draw before the range steps down. |
| `compact` | `boolean` | `false` | Just the strip: no name, status or axis, for dense lists. |
| `loading` | `boolean` | `false` | Pulsing placeholder bars and aria-busy. |
| `locale` | `string` |  | Date and percent formatting. Defaults to the reader's. |

### dayStatus / dayUptime

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `day` (required) | `UptimeDay` |  | The rules the strip uses, exported: downtime makes a day down, degraded minutes make it degraded, and uptime is 1 − downtime ÷ 1440 unless given. |

## Behavior

- Uptime counts only full outages; degraded minutes are shown but don't lower the percentage, which is floored so 99.999% never rounds up to 100%.
- A service that started reporting recently is padded with no-data bars, so every row on a status page covers the same range.
- Pointing is resolved from the strip's width, not per bar, so moving across the 2px gaps never flickers the tooltip.
- On touch, a tap pins the day's tooltip and a tap elsewhere releases it; nothing depends on hover.

## Motion

- One tooltip glides between days on the follow spring (650/45) and clamps inside the strip at both ends; it fades in over 140ms from 3px below and out in 80ms.
- Pointing at a day dims the rest to 35% in 150ms and lifts that bar 8% from its base, so a single amber day reads against its neighbors.
- The uptime figure rolls with NumberFlow when the range changes. Reduced motion jumps the tooltip, drops the lift and keeps the fades.

## Accessibility

- A read-only grid with one tab stop; each day is a labeled cell (date, status, uptime, incidents) reached through aria-activedescendant.
- Left and Right move a day, PageUp and PageDown a week, Home and End to the ends; Escape hides the tooltip. Keyboard moves land without gliding.
- Status is never color alone: the header, tooltip and cell labels all say it in words.
