# Tabs

Sliding underline or pill, panels that crossfade and glide to height.

```bash
npx shadcn@latest add weareparagon/baseford-ui/tabs
```

Source: [components/ui/tabs.tsx](../components/ui/tabs.tsx)

## Usage

```tsx
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "@/components/ui/tabs";

<Tabs defaultValue="deployments">
  <TabsList aria-label="Project">
    <TabsTab value="overview">Overview</TabsTab>
    <TabsTab value="deployments" count={24}>Deployments</TabsTab>
    <TabsTab value="settings" dot>Settings</TabsTab>
  </TabsList>
  <TabsPanels className="pt-4">
    <TabsPanel value="overview">…</TabsPanel>
    <TabsPanel value="deployments">…</TabsPanel>
    <TabsPanel value="settings">…</TabsPanel>
  </TabsPanels>
</Tabs>
```

## Props

### Tabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| number \| null` |  | The active tab, controlled. Null shows no tab as active. |
| `defaultValue` | `string \| number \| null` | `0` | The tab active on first render, uncontrolled. |
| `onValueChange` | `(value, details) => void` |  | Called when a tab is picked by click, tap or keyboard. |
| `variant` | `"underline" \| "pill"` | `"underline"` | A hairline with a sliding 2px underline, or a soft filled pill behind the active tab. |
| `size` | `"sm" \| "md"` | `"md"` | Underline tabs are 36px or 40px tall; pill tabs 28px or 32px. |

### TabsList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `activateOnFocus` | `boolean` | `true` | Arrow keys activate the tab they land on. Set false when a panel is expensive to render. |
| `loopFocus` | `boolean` | `true` | Arrow keys wrap from the last tab to the first. |
| `wrapperClassName` | `string` |  | Classes for the outer element that holds the hairline, for padding the list inside a card. |

### TabsTab

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string \| number` |  | Matches the panel it shows. |
| `icon` | `ReactNode` |  | Icon before the label, 16px (14px at sm), dimmed until the tab is active. |
| `count` | `number` |  | A count after the label. Rolls digit by digit when it changes. |
| `dot` | `boolean` | `false` | A small dot for something new in that tab. Pops in and out. |
| `disabled` | `boolean` | `false` | Dimmed and skipped by click; still reachable by arrow keys, as the pattern expects. |
| `render` | `ReactElement` |  | Render the tab as a link: pass <Link href=… /> with nativeButton={false}. |

### TabsPanels

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `animateHeight` | `boolean` | `true` | Glide between panels of different heights instead of snapping the page below. |

### TabsPanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string \| number` |  | The tab that shows this panel. |
| `keepMounted` | `boolean` | `false` | Keep the panel in the DOM while hidden, to preserve its state. |

## Behavior

- The list scrolls sideways when the tabs outgrow it, with fades on whichever edge has more; the active tab is scrolled clear of the fade, and only the list scrolls, never the page.
- Panels share one grid cell: the outgoing panel leaves the flow as it fades, so the container measures the incoming one and eases to its height.
- Switching by keyboard renders on the same frame: the underline, the panel and the height all jump rather than animate.
- Counts sit in their own pill, so a change from 9 to 10 widens the tab and the indicator follows it.

## Motion

- The indicator slides and resizes over 240ms on ease-in-out-quart, from Base UI's measured position, so it is correct after fonts load or counts change.
- Incoming panels fade and travel 8px from the side of the tab you picked in 220ms (ease-out-expo); outgoing ones fade in 120ms. The height follows over 260ms.
- Counts roll over 420ms; the dot pops on a spring; labels press to 0.97. Reduced motion keeps the fades and drops the travel, the roll and the pop.

## Accessibility

- Base UI tablist, tab and tabpanel roles with aria-selected and aria-controls wired up.
- Left and Right move between tabs and activate them, Home and End jump to the ends, Tab moves into the panel.
- Counts and the dot have screen-reader text, so the tab reads as “Deployments (24)” or “Settings, updated”.
