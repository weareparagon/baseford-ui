# Milestone Track

A read-only phase tracker with dated milestones, a shape per status and optional detail.

```bash
npx shadcn@latest add weareparagon/baseford-ui/milestone-track
```

Source: [components/ui/milestone-track.tsx](../components/ui/milestone-track.tsx)

## Usage

```tsx
import { Milestone, MilestoneTrack } from "@/components/ui/milestone-track";

<MilestoneTrack aria-label="Permit application progress" value={2}>
  <Milestone title="Submitted" date="2026-10-06" />
  <Milestone title="Intake check" date="2026-10-09" />
  <Milestone title="Plan review" date="2026-12-04" dateLabel="Due" description="Structural and fire">
    <p>Two of three disciplines have signed off.</p>
  </Milestone>
  <Milestone title="Determination" date="2026-12-18" dateLabel="Est." />
  <Milestone title="Issued" />
</MilestoneTrack>
```

## Props

### MilestoneTrack

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | Index of the current milestone. Earlier ones read as complete and later ones as upcoming, unless a milestone sets its own status. |
| `orientation` | `"auto" \| "horizontal" \| "vertical"` | `"auto"` | auto is a row that stacks when its own width drops under 26rem. |
| `timeZone` | `string` | `"UTC"` | IANA zone the dates are shown in. |
| `locale` | `string` |  | BCP 47 tag for dates. |
| `animated` | `boolean` | `true` | Run the connector out to the current phase on first view. |
| `aria-label` | `string` | `"Progress"` | Names the list for screen readers. |

### Milestone

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | The phase name. |
| `status` | `"complete" \| "current" \| "upcoming" \| "blocked" \| "skipped"` |  | Overrides the status derived from the track's value. Blocked and skipped are always set here. |
| `date` | `Date \| number \| string` |  | When it happened or is due, rendered with Intl in a time element. |
| `dateLabel` | `string` |  | A word before the date: "Due", "Est.", "Target". |
| `description` | `ReactNode` |  | One quiet line under the date, clamped to two lines. |
| `children` | `ReactNode` |  | Detail for a popover. With it the milestone becomes a button; without it, plain text. |
| `open / defaultOpen / onOpenChange` | `boolean / boolean / (open: boolean) => void` |  | Popover state, when there is detail. |

## Behavior

- A status tracker, not a wizard: milestones are never navigation, and only one with detail is pressable.
- The connector fills as far as the furthest milestone reached, passing over a skipped one; a blocked milestone counts as reached.
- Blocked and skipped say so in a visible word; the stacked layout comes from a container query, so there is no measuring and no flash on load.
- Long titles truncate, dates wrap rather than clip, and descriptions clamp to two lines.

## Motion

- First view runs the connector out to the current phase, 200ms per segment and 60ms apart, capped at the fifth.
- The detail popover grows from its milestone, 150ms on the expo ease-out with a 0.96 scale, and leaves in 100ms; the chevron turns with it.
- Reduced motion fills the connector at once and fades the popover without scale.

## Accessibility

- An ordered list with aria-current="step" on the current milestone, or on the blocked one when nothing is current.
- Each item reads its position, title, status and date; markers are decorative because the status is also text.
- Status never depends on color: a filled tick, a ringed dot, an open circle, a diamond with a mark and a dashed struck circle. Detail opens with Enter or Space and returns focus on Escape.
