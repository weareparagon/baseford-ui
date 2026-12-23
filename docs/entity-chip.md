# Entity Chip

Inline mention of a person, repo or issue with a lazy-loading hover card.

```bash
npx shadcn@latest add weareparagon/baseford-ui/entity-chip
```

Source: [components/ui/entity-chip.tsx](../components/ui/entity-chip.tsx)

## Usage

```tsx
import { EntityChip } from "@/components/ui/entity-chip";

<p>
  Assigned to{" "}
  <EntityChip
    name="Jonas Lindqvist"
    href="/crew/lindqvist"
    load={() => fetch("/api/crew/lindqvist/card").then((r) => r.json())}
  />
</p>

<EntityChip kind="issue" status="active" reference="WO-2231" name="Hydraulic pump, no. 2 system" href="/work-orders/2231" />
```

## Props

### EntityChip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | Display name. Truncates in the chip, wraps in full in the card. |
| `href` | `string` |  | Where the chip goes. It renders a real link, so middle-click and copy link work. |
| `kind` | `"user" \| "team" \| "repo" \| "issue"` | `"user"` | Sets the leading glyph and the card header. |
| `reference` | `string` |  | A short key shown in mono before the name, like "ENG-482". |
| `avatarSrc` | `string` |  | Picture for users and teams. Falls back to initials on a stable neutral tone. |
| `status` | `"open" \| "active" \| "done" \| "closed"` |  | Issue state: hollow, half, checked or crossed, in color as well as shape. |
| `icon` | `ReactNode` |  | Replaces the leading glyph. |
| `details` | `EntityDetails` |  | Card content you already have: { subtitle, description, meta: [{ icon, label }] }. |
| `load` | `() => Promise<EntityDetails>` |  | Fetches the card content, starting as soon as the pointer or focus arrives. |
| `card` | `ReactNode` |  | A fully custom card body instead of the details layout. |
| `size` | `"sm" \| "md"` | `"sm"` | 20px to sit in a line of text, or 24px to stand alone in fields and rows. |
| `self` | `boolean` | `false` | A mention of the reader, drawn one step stronger. |
| `unavailable` | `boolean` | `false` | Deleted or private: muted, dashed, not a link and no card. |
| `delay` | `number` | `500` | Milliseconds of hover or focus before the card opens. |
| `closeDelay` | `number` | `200` | Milliseconds before it closes once the pointer leaves chip and card. |
| `side` | `"top" \| "bottom"` | `"bottom"` | Preferred side for the card. It flips when there is no room. |
| `container` | `HTMLElement \| RefObject` |  | Where the card portals to. |

### useEntityDetails

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `load` | `() => Promise<EntityDetails>` |  | The same lazy lifecycle without the chip. Returns { status, details, prefetch }. |
| `initial` | `EntityDetails` |  | Details already in hand; skips loading. |

## Behavior

- Loading starts on pointer enter or focus, so the 500ms open delay usually hides the whole request and the card opens full.
- The header (glyph, name, reference, status) comes from the chip and is there on the first frame; only the subtitle and body wait. The skeleton is built on the same 16 and 18px line boxes, so the swap moves nothing.
- The skeleton holds off for 150ms and, once shown, stays at least 300ms. A failed load says so in the card and retries on the next hover; answers that arrive after unmount are dropped.
- Long names truncate at 16rem or the container width, whichever is smaller, and wrap in full in the card. Unavailable entities drop the link and the card instead of opening an empty one.

## Motion

- The card grows from the chip (transform-origin from the positioner): opacity with scale 0.96, 4px of travel and a 2px blur that clears, 200ms on ease-out-expo; it leaves in 150ms.
- When details land the card's height glides to fit in 240ms on the in-out curve while the skeleton crossfades out in 100ms and the content fades in over 200ms.
- Press scales the chip to 0.97 in 75ms. Reduced motion keeps the fades, drops the scale, travel, blur and height glide, and stops the skeleton pulse.

## Accessibility

- The chip is a link whose accessible name is its reference and name, so it reads as “WO-2231 Hydraulic pump, no. 2 system”.
- Keyboard focus opens the card after the same delay and Escape closes it without moving focus; the card is a visual preview only and is not read out, so everything in it must also live at the link's destination.
- Issue status is carried by shape as well as color; inline chips follow the inline-link exception for target size, standalone chips grow their hit area to 44px on touch.
