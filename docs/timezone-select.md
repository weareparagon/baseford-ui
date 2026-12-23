# Timezone Select

Every IANA zone with live local time, searchable by city, name or offset.

```bash
npx shadcn@latest add weareparagon/baseford-ui/timezone-select
```

Source: [components/ui/timezone-select.tsx](../components/ui/timezone-select.tsx)

## Usage

```tsx
import { TimezoneSelect } from "@/components/ui/timezone-select";

// Starts on the viewer's zone.
<TimezoneSelect label="Time zone" onValueChange={(tz) => save({ timeZone: tz })} />

<TimezoneSelect value={site.timeZone} onValueChange={setSiteZone} size="sm" showDetected={false} />
```

## Props

### TimezoneSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The IANA id, when controlled. |
| `defaultValue` | `string \| null` | `the viewer's zone` | The initial zone, when uncontrolled. |
| `onValueChange` | `(timeZone: string) => void` |  | Called with the IANA id when a zone is chosen. |
| `timeZones` | `string[]` |  | Restrict the list to these ids. |
| `showDetected` | `boolean` | `true` | Pin the viewer's zone at the top under Your time zone. |
| `label` | `ReactNode` |  | Visible label above the trigger. |
| `aria-label` | `string` | `"Time zone"` | Accessible name when there's no visible label. |
| `locale` | `string` |  | BCP 47 tag for the clock. Defaults to the browser's. |
| `hour12` | `boolean` |  | 12-hour clock. Defaults to the locale's habit. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `disabled` | `boolean` | `false` | Ignores input. |
| `name` | `string` |  | Submits the IANA id with a form. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Portal target for the list. |

### Helpers

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `getTimeZones` | `(now?: Date) => TimeZoneInfo[]` |  | Every zone with city, generic name, region and current offset. Cached per minute. |
| `filterTimeZones` | `(zones, query) => TimeZoneInfo[]` |  | The search the list uses: word starts, aliases like PST or IST, and offsets like +5:30. |
| `zoneOffset` | `(timeZone: string, at?: Date) => number` |  | Minutes ahead of UTC at that instant. |
| `formatOffset` | `(minutes: number) => string` |  | "GMT+5:30", "GMT−3", "GMT". |
| `useDetectedTimeZone / useMinute` | `() => string \| null / () => number \| null` |  | The viewer's zone, and a minute ticker that pauses in hidden tabs. Null on the server. |

## Behavior

- Zones come from Intl.supportedValuesOf with UTC added; engines that lack it fall back to 18 common zones. Old spellings (Calcutta, Kiev, Saigon) show their current names and are found by both.
- Browsing groups by region, west to east. Searching collapses to one ranked list: exact city, then city prefix, then any word, with aliases (PST, IST, CET) and offsets (+5:30, UTC−3).
- Times tick on the minute boundary and stop while the tab is hidden. A +1 or −1 marks zones already on another day from the viewer.
- The list and clock only render in the browser; the trigger reserves its space with placeholders so hydration never shifts it.

## Motion

- The trigger's clock is two rolling numbers: changing zone rolls the hours, a new minute rolls the minutes. The city swaps with an 8px rise and 2px blur, 220ms on the expo ease-out.
- The list grows from the trigger in 160ms and the highlight glides after the pointer on a spring, jumping instantly for arrow keys and typing. Reduced motion keeps fades and drops travel, blur and rolls.

## Accessibility

- A combobox with the search input inside the popup: arrows move, Enter chooses, Escape closes and returns focus to the trigger.
- Group labels are real group headings; the day marker has a spoken label (next day, previous day). The trigger's clock is hidden from screen readers so it doesn't chatter every minute.
