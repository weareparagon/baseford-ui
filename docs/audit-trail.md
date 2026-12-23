# Audit Trail

A read-only record of who did what, when and from where, with field-level changes.

```bash
npx shadcn@latest add weareparagon/baseford-ui/audit-trail
```

Source: [components/ui/audit-trail.tsx](../components/ui/audit-trail.tsx)

## Usage

```tsx
import { AuditTrail, type AuditEntry } from "@/components/ui/audit-trail";

const entries: AuditEntry[] = [
  {
    id: "e4473",
    at: "2026-11-24T14:02:07Z",
    actor: { name: "R. Okafor", id: "badge 20417" },
    action: "Updated",
    target: { type: "case", label: "CR-2026-04417" },
    outcome: "success",
    source: "10.42.8.117",
    seq: 4473,
    hash: "9f3a2c81d0e4b7a6",
    changes: [{ field: "Status", before: "Under review", after: "Pending determination" }],
    request: { "Request ID": "req_8Kd2vQ41" },
  },
];

<AuditTrail
  caption="Access log for case CR-2026-04417"
  entries={entries}
  integrity={{ state: "verified", detail: "#4464–#4473" }}
/>
```

## Props

### AuditTrail

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `entries` (required) | `AuditEntry[]` |  | The record. Sorted by time, grouped by UTC day. |
| `caption` (required) | `string` |  | Names the table for assistive tech. |
| `filter` | `AuditFilter` |  | Controlled filter: { actors, actions, outcomes }. An empty list means any. |
| `defaultFilter` | `AuditFilter` |  | Initial filter when uncontrolled. |
| `onFilterChange` | `(filter: AuditFilter) => void` |  | Called when a chip or menu item is toggled, or the filter is cleared. |
| `filterable` | `boolean` | `true` | Show the chip bar. Turn off when filtering lives elsewhere. |
| `expanded` | `string[]` |  | Controlled ids of the entries whose details are open. |
| `defaultExpanded` | `string[]` | `[]` | Entries open on first render. |
| `onExpandedChange` | `(ids: string[]) => void` |  | Called when a row opens or closes. |
| `integrity` | `AuditIntegrity` |  | Adds the sequence and hash column, the chain indicator in the footer, and a marker row at each gap. The caller verifies; the component only reports. |
| `order` | `"newest" \| "oldest"` | `"newest"` | Which end of the record comes first. |
| `timeZone` | `string` |  | Zone for the local time in tooltips and details. Defaults to the browser's. |
| `size` | `"sm" \| "md"` | `"sm"` | 32px or 40px rows. |
| `loading` | `boolean` | `false` | Skeleton rows while the first page arrives. |
| `empty` | `ReactNode` | `"No activity recorded yet"` | Shown when there are no entries at all. |

### AuditEntry

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable id. |
| `at` (required) | `Date \| string \| number` |  | When it happened. Shown as UTC clock time. |
| `actor` (required) | `{ name: string; kind?: "person" \| "system" \| "service"; id?: string }` |  | People get initials in a circle; systems and service accounts a square glyph and mono type. |
| `action` (required) | `string` |  | The verb: Viewed, Exported, Updated. |
| `target` (required) | `{ label: string; type?: string }` |  | What it was done to. |
| `outcome` (required) | `"success" \| "denied" \| "failed"` |  | Drawn as a shape and a word. |
| `reason` | `string` |  | Why it was denied or failed. Shown first in the details. |
| `source` | `string` |  | Address, workstation or site. |
| `changes` | `AuditChange[]` |  | Field-level before and after. |
| `request` | `Record<string, string>` |  | Request metadata, listed as label and value. |
| `seq` | `number` |  | Position in the chain. |
| `hash` | `string` |  | The entry's hash. Eight characters in the row, all of it in the details. |

### AuditChange

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `field` (required) | `string` |  | The field's name as a person would say it. |
| `before` | `string \| null` |  | The old value. Empty reads as “empty”. |
| `after` | `string \| null` |  | The new value. |

### filterAuditEntries

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(entries, filter)` | `AuditEntry[]` |  | The entries a filter lets through. The same shape works for a server-side query. |

## Behavior

- Read-only by design: no edit, delete or reorder anywhere. The only action is copying one entry as JSON, with an ISO timestamp.
- Columns give way by container width, not viewport: source below 54rem, sequence and hash below 40rem, and under 30rem the actor moves beneath the event. Whatever leaves the row is still in its details.
- Filter options are counted from the whole record, so a chip never disappears under the pointer. A filter with no matches offers to clear itself.
- Days are split on UTC midnight and their headers stick under the table header. Gap rows sit between the two entries on either side of the missing sequence numbers.
- Local time is rendered only after hydration, so server and client never disagree about the reader's zone.

## Motion

- A row's details grow from the row: height and opacity over 200ms on the expo ease-out, closing in 140ms; the chevron turns in 150ms.
- Opened from the keyboard (Enter, Space, Right arrow) the panel is simply there, no animation.
- Reduced motion drops the height animation and the chevron turn; nothing else moves.

## Accessibility

- A real table with a caption; each day is a tbody with a rowgroup header. Outcomes are a shape plus a word, never color alone.
- Each timestamp is a time element whose accessible text carries UTC, the date and the local time; the tooltip shows the same to sighted users.
- Each row's toggle is a button with aria-expanded and aria-controls. Right arrow opens, Left closes, Enter and Space toggle. Clicking the row does the same.
- The entry count is a polite live region, so filtering announces “3 of 8 entries”.
