# Mobile Tab Bar

Bottom destinations with a gliding indicator, count badges and a raised center action.

```bash
npx shadcn@latest add weareparagon/baseford-ui/mobile-tab-bar
```

Source: [components/ui/mobile-tab-bar.tsx](../components/ui/mobile-tab-bar.tsx)

## Usage

```tsx
import { MobileTabBar, MobileTabBarItem, MobileTabBarAction } from "@/components/ui/mobile-tab-bar";

<MobileTabBar
  value={pathname}
  onValueChange={(v) => router.push(v ?? "/")}
  onReselect={() => window.scrollTo({ top: 0, behavior: "smooth" })}
>
  <MobileTabBarItem value="/route" label="Route" icon={<CalendarIcon />} />
  <MobileTabBarItem value="/assets" label="Assets" icon={<TagIcon />} />
  <MobileTabBarAction label="Log fault" icon={<PlusIcon />} onClick={startFaultReport} />
  <MobileTabBarItem value="/inbox" label="Inbox" icon={<InboxIcon />} count={3} badgeLabel="3 unread" />
  <MobileTabBarItem value="/more" label="More" icon={<MenuIcon />} />
</MobileTabBar>
```

## Props

### MobileTabBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The current screen's item value. Pass it from your router. |
| `defaultValue` | `string \| null` | `null` | Starting destination when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when a different destination is pressed. |
| `onReselect` | `(value: string) => void` |  | Called when the current destination is pressed again. Scroll its screen to the top here. |
| `position` | `"fixed" \| "absolute" \| "static"` | `"fixed"` | Fixed to the viewport, absolute to a positioned ancestor (previews, split panes), or in the flow. |
| `hideLabels` | `boolean` | `false` | Icons only, 48px tall. Labels remain the accessible names. |
| `label` | `string` | `"Primary"` | Names the navigation landmark. |

### MobileTabBarItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique within the bar. |
| `label` (required) | `string` |  | One or two words under the icon, and the accessible name. |
| `icon` (required) | `ReactNode` |  | Drawn at 20px. |
| `activeIcon` | `ReactNode` |  | Replaces icon while current, e.g. a filled version. |
| `count` | `number` |  | Badge on the icon. Hidden at 0, capped at 99+. |
| `dot` | `boolean` | `false` | A bare dot for something new without a number. |
| `badgeLabel` | `string` |  | What the badge means to a screen reader. Defaults to "{count} new". |
| `href` | `string` |  | Makes the item a link. |
| `render` | `ReactElement` |  | Your router's Link; the item's props are merged onto it. |
| `disabled` | `boolean` | `false` | Dims the item and ignores presses. |

### MobileTabBarAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Accessible name and the text under the button. |
| `icon` (required) | `ReactNode` |  | Drawn at 20px inside the 48px raised button. |
| `onClick` | `(event) => void` |  | It is an action, not a destination: it never becomes current. |

## Behavior

- Three to five slots share the width equally and never shrink below their 56px height, so each target is at least 48px in both directions on a 320px screen.
- Pressing the current destination does not fire onValueChange; it fires onReselect, the convention for returning a screen to its top.
- Labels truncate at one line rather than wrap; keep them to one or two words. Counts above 99 show 99+.
- The bar pads itself by the bottom, left and right safe-area insets, so the home indicator never sits on a target. Give the scrolling content the bar's height as bottom padding.

## Motion

- One 32px line on the bar's top edge glides to the current destination on the snappy spring (stiffness 700, damping 60); it is the only thing that travels.
- Icons press to 0.9 and the action to 0.94 in 75ms. Re-pressing the current tab hops its icon 3px over 220ms as the screen returns to the top.
- Badges pop in from half size on the pop spring and leave in 100ms.
- A switch made from the keyboard moves the line on the same frame. Reduced motion does the same for every switch, and drops the hop and the badge scale.

## Accessibility

- A nav landmark holding a list of links or buttons, not a tablist: these are destinations, so the current one carries aria-current=page and Tab moves between them.
- Every item is named by its label even with hideLabels; a badge adds its meaning in words ("3 unread") after the name.
- Current is shown by the line, a brighter icon and label together, never by color alone. The focus ring hugs the icon and label rather than the whole cell.
