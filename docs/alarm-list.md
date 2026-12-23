# Alarm List

A live alarm list with acknowledge, shelve and a scroll position that holds.

```bash
npx shadcn@latest add weareparagon/baseford-ui/alarm-list
```

Source: [components/ui/alarm-list.tsx](../components/ui/alarm-list.tsx)

## Usage

```tsx
import { AlarmList, useAlarms } from "@/components/ui/alarm-list";

const alarms = useAlarms(initialAlarms);

<AlarmList
  label="Compressor station 4"
  alarms={alarms.alarms}
  onAcknowledge={alarms.acknowledge}
  onAcknowledgeAll={alarms.acknowledgeAll}
  onShelve={alarms.shelve}
  onUnshelve={alarms.unshelve}
/>
```

## Props

### AlarmList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `alarms` (required) | `Alarm[]` |  | { id, severity, raisedAt, source, message, state, shelvedUntil? }. Times are epoch milliseconds; the list sorts them itself. |
| `label` | `string` | `"Alarms"` | The heading, and the list's accessible name. |
| `onAcknowledge` | `(id: string) => void` |  | Adds the Ack button and the A key to unacknowledged rows. |
| `onAcknowledgeAll` | `(ids: string[]) => void` |  | Adds Acknowledge all to the header. Called with the ids that were unacknowledged. |
| `onShelve` | `(id: string, minutes: number) => void` |  | Adds the shelve menu and the S key. Leave out to remove shelving. |
| `onUnshelve` | `(id: string) => void` |  | Adds a button on shelved rows that brings the alarm back. |
| `shelveDurations` | `number[]` | `[15, 60, 480]` | Choices in the shelve menu, in minutes. |
| `sort` | `"priority" \| "time"` | `"priority"` | By severity then newest, or newest first. Cleared and shelved alarms always sink. |
| `blink` | `boolean` | `false` | Unacknowledged markers pulse slowly. Never under reduced motion; paused off screen. |
| `now` | `number` |  | The current time in epoch ms, for a simulated or server clock. Defaults to the device clock, read every 15 seconds. |
| `maxHeight` | `number \| string` | `360` | Height the rows scroll within. |
| `hints` | `boolean` | `true` | Show the keyboard shortcuts under the list. Hidden on touch. |

### AlarmRow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `alarm` (required) | `Alarm` |  | The alarm drawn. Usable on its own, outside a list. |
| `now` | `number \| null` | `null` | Epoch ms for the relative time. null shows the raised time alone. |
| `tabbable` | `boolean` | `true` | Whether the row and its buttons are in the tab order. The list keeps one row tabbable. |
| `entering` | `boolean` | `false` | Washes the row once in its severity tone as it mounts. |
| `blink` | `boolean` | `false` | Pulse the unacknowledged marker. |
| `shelveDurations` | `number[]` | `[15, 60, 480]` | Choices in the shelve menu, in minutes. |
| `onAcknowledge / onShelve / onUnshelve` | `see AlarmList` |  | The same handlers the list takes; each one left out removes its control. |

### useAlarms

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `initial` | `Alarm[]` | `[]` | Returns { alarms, counts, dispatch, raise, acknowledge, acknowledgeAll, shelve, unshelve, clear, remove }. |
| `options.getNow` | `() => number` | `Date.now` | The clock shelving is measured against. Shelved alarms return on their own when their time is up. |

### alarmsReducer / sortAlarms / countAlarms

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `alarms` (required) | `Alarm[]` |  | The pure rules, exported for a store of your own: the transitions, the list's order, and standing counts by severity plus unacknowledged. |

### SeverityShape

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` (required) | `"critical" \| "caution" \| "advisory"` |  | Square, triangle or diamond. |
| `size` | `number` | `10` | Width and height in px. |

## Behavior

- New alarms never push what the operator is reading: once the list is scrolled, the first visible row is pinned in place and a pill counts what arrived above. Pressing it returns to the top.
- A shelved alarm sinks to the bottom with its return time, and comes back unacknowledged when the time is up or it is unshelved, because someone has to look at it again.
- Raising an id that is already listed replaces it at the top; the condition came back.
- The row has three shapes by its container's width, not the viewport's: stacked in a narrow panel, two lines in a medium one, a single table line when wide. Messages wrap until the single-line shape, where they truncate.
- The action slot is a fixed width, so Ack, Acked, Cleared and Shelved swap without the row reflowing.

## Motion

- An arriving row washes once in its severity's soft tone, held for 40% of 1800ms and eased out. Unacknowledged rows carry a steady 3px marker instead of blinking; blink is opt-in at a 2.5s pulse.
- Acknowledging draws the tick in 200ms and steps the message down a weight; rows that load acknowledged are already settled. Header counts roll.
- The shelve menu grows from its trigger, scale 0.97 and opacity over 150ms, out in 100ms; opened from the S key it follows the same curve. The new-alarms pill drops in 4px.
- Reduced motion removes the tick's draw, the pulse, the menu's scale and smooth scrolling; the wash is a color fade and stays.

## Accessibility

- A labeled list with one row in the tab order. Up, Down, Home and End move between rows, A acknowledges and S opens the shelve menu for the focused row; Tab reaches the row's own buttons.
- Each row is read as one sentence: severity, state, source, message, when it was raised and, if shelved, until when. Severity has a shape as well as a color.
- A critical arrival is announced assertively; cautions and advisories wait in a polite region.
- Focus stays on the row after acknowledging, and moves to the next row after shelving, since the shelved row has left for the bottom. Escape returns to the shelve button.
