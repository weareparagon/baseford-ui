# Relative Time

“3 minutes ago” that wakes only when its words change, digits rolling.

```bash
npx shadcn@latest add weareparagon/baseford-ui/relative-time
```

Source: [components/ui/relative-time.tsx](../components/ui/relative-time.tsx)

## Usage

```tsx
import { RelativeTime } from "@/components/ui/relative-time";

<RelativeTime date={alarm.raisedAt} />

// Short words, and stay relative forever.
<RelativeTime date={job.completedAt} format="narrow" absoluteAfter={Infinity} />
```

## Props

### RelativeTime

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `date` (required) | `Date \| string \| number` |  | The moment to describe: a Date, a timestamp in ms, or an ISO string. Unparseable input renders “Unknown date”. |
| `format` | `"long" \| "short" \| "narrow"` | `"long"` | “3 minutes ago”, “3 min. ago” or “3m ago”, in the reader's language. |
| `numeric` | `"auto" \| "always"` | `"auto"` | auto says “yesterday” and “now”; always says “1 day ago”. |
| `absoluteAfter` | `number` | `604800000 (7 days)` | Milliseconds after which it shows the date instead, with the year only when it differs. Infinity stays relative. |
| `live` | `boolean` | `true` | Keep the words current. Off, it renders once at mount. |
| `tooltip` | `boolean` | `true` | Full date, time and time zone on hover. |
| `locale` | `string` |  | BCP 47 locale. Defaults to the reader's. |

### useRelativeTime

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `date` (required) | `Date \| string \| number` |  | First argument. Returns { text, parts, absolute, full, iso, unit } on the same update schedule, for rendering your own markup. |
| `options` | `{ format, numeric, absoluteAfter, live, locale }` |  | Second argument, the same options as the component. |

## Behavior

- Each instance sets one timer for the exact moment its words next change: every 10 seconds under a minute, on the minute under an hour, on the hour under a day. A feed of 200 timestamps is mostly asleep.
- Timers stop while the tab is hidden and catch up the moment it's visible again, so coming back after lunch rolls “4 minutes ago” straight to the right answer.
- Hydration safe: the server renders a fixed UTC date (it can't know the reader's clock or zone) and the client swaps in the relative words right after hydration, with no mismatch.
- A timestamp up to 30 seconds in the future reads “now”, because that's server clock skew, not a plan. Real future times read “in 3 hours”, then flip to a date past the threshold.

## Motion

- The number rolls to its next value (NumberFlow, 420ms expo ease-out) while the words around it stay put, so the change reads as time passing rather than a flash.
- When the unit changes (50 seconds becoming 1 minute) the number swaps instead of rolling backwards.
- The tooltip grows from the time: scale 0.96 and a 2px blur that clears, 150ms in, 100ms out, instant when moving between times. Reduced motion keeps a plain fade and no roll.

## Accessibility

- A real time element with a machine-readable dateTime, so assistive tech and parsers get the exact moment.
- Deliberately not a live region: a timestamp that re-announced itself every minute would be noise.
- The tooltip is supplementary; the visible words carry the meaning on their own, including on touch where tooltips don't open.
