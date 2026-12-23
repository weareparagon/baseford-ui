# Status Bar

Console footer strip whose items flash and announce when their value changes.

```bash
npx shadcn@latest add weareparagon/baseford-ui/status-bar
```

Source: [components/ui/status-bar.tsx](../components/ui/status-bar.tsx)

## Usage

```tsx
import {
  StatusBar, StatusBarItem, StatusBarSeparator,
  StatusBarSpacer, StatusBarClock,
} from "@/components/ui/status-bar";

<StatusBar>
  <StatusBarItem label="Connection" tone={online ? "success" : "danger"} watch={online} minChars={10}>
    {online ? "Connected" : "Link lost"}
  </StatusBarItem>
  <StatusBarSeparator />
  <StatusBarItem label="Selection" watch={selected.length} onClick={clearSelection}>
    {selected.length} selected
  </StatusBarItem>
  <StatusBarSpacer />
  <StatusBarClock />
</StatusBar>
```

## Props

### StatusBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `"Status bar"` | Accessible name of the group. |

### StatusBarItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | What the item is ("Connection"). Shown as a tooltip and read before the text. |
| `tone` | `"neutral" \| "success" \| "warning" \| "danger" \| "info"` | `"neutral"` | Colors the icon or mark only. Each tone draws its own shape when no icon is given. |
| `icon` | `ReactNode` |  | A 12px icon before the text, in place of the tone mark. |
| `watch` | `string \| number \| boolean \| null` |  | When this changes after mount, the item flashes once and its text is announced. |
| `announce` | `boolean` | `true` | Set false for items that change constantly, so they flash but stay silent. |
| `minChars` | `number` |  | Reserves this many characters of width so changing text never moves the items after it. |
| `secondary` | `boolean` | `false` | Hidden when the bar is narrower than 520px. |
| `onClick` | `(event) => void` |  | Makes the item a button. |
| `href` | `string` |  | Makes the item a link. render does the same with your router's link. |
| `side` | `"top" \| "bottom"` | `"top"` | Tooltip side; use bottom for a bar at the top of the screen. |

### StatusBarSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A 12px hairline between items. |

### StatusBarSpacer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Pushes everything after it to the right edge. |

### StatusBarClock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `zone` | `"zulu" \| "local"` |  | Controlled zone. |
| `defaultZone` | `"zulu" \| "local"` | `"zulu"` | Starting zone when uncontrolled. |
| `onZoneChange` | `(zone: "zulu" \| "local") => void` |  | Called when the clock is pressed. |
| `seconds` | `boolean` | `true` | Show seconds. They hide on their own under 520px. |

### useClock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `returns` | `number \| null` |  | The current time in whole seconds, or null on the server and during hydration. One shared timer for every caller. |

## Behavior

- Set in mono with tabular numerals, and minChars reserves width, so a count, a state word or a clock can change every second without nudging its neighbours.
- An item is plain text until it has onClick (a button) or href (a link); only those take hover, press and focus.
- Under 520px of bar width, items marked secondary and the clock's seconds drop out and padding tightens. The bar measures itself, not the viewport.
- Every clock on the page shares one timer that re-arms on the second boundary, so it never drifts, and it stops while the tab is hidden. The clock renders dashes until hydration, so server and client always agree.

## Motion

- When a watched value changes, a single wash fades out over the item in 900ms on the expo ease-out: it says where the change was, and nothing moves.
- Interactive items step their background in 100ms and their content dips to 0.97 on press. Tooltips grow from the item in 150ms after a 400ms wait.
- Reduced motion shortens the wash to 400ms and keeps it, since it is opacity only; the tooltip drops its scale.

## Accessibility

- A labelled group. Each item's label is read before its text ("Connection: Link lost"), and tone is never the only signal: every tone has its own shape and the text says the state.
- One polite live region serves the whole bar; a watched change writes that item's text into it. The clock never announces a tick.
- Buttons and links are in the tab order with a visible inset ring; static items are not focusable. On touch, interactive items reach above the 24px bar to a 44px target.
