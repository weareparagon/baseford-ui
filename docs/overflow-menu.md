# Overflow Menu

Folds the least important controls into More as it narrows, by priority.

```bash
npx shadcn@latest add weareparagon/baseford-ui/overflow-menu
```

Source: [components/ui/overflow-menu.tsx](../components/ui/overflow-menu.tsx)

## Usage

```tsx
import { OverflowMenu } from "@/components/ui/overflow-menu";

<OverflowMenu
  label="View options"
  items={[
    { id: "filter", label: "Filter", icon: <FilterIcon />, priority: 10, onSelect: openFilter },
    { id: "sort", label: "Sort", icon: <SortIcon />, priority: 8, onSelect: openSort },
    { id: "done", label: "Hide closed", icon: <CheckIcon />, pressed: hideClosed, onSelect: toggleDone },
    { id: "export", label: "Export CSV", icon: <DownloadIcon />, priority: 1, onSelect: exportCsv },
  ]}
  end={<Button>New discrepancy</Button>}
/>
```

## Props

### OverflowMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `OverflowItem[]` |  | Every control, in bar order. Those that don't fit fold into the menu, in the same order. |
| `label` (required) | `string` |  | Accessible name of the toolbar. |
| `moreLabel` | `string` | `"More"` | Name of the overflow button; the folded count is appended: "More, 3 items". |
| `end` | `ReactNode` |  | Content after the collapsible region that never folds, such as the primary action. |
| `onOverflowChange` | `(hidden: string[]) => void` |  | Called with the ids currently folded into the menu. |

### OverflowItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable key. |
| `label` (required) | `string` |  | Button text, or its name and tooltip when iconOnly. |
| `icon` | `ReactNode` |  | 16px icon, shown in the bar and the menu. |
| `onSelect` | `() => void` |  | Runs from the bar button or the menu item. |
| `priority` | `number` | `0` | Higher stays longer. Folding is strict: nothing lower ranked stays in the bar once a higher one has folded. Ties fold from the end. |
| `pressed` | `boolean` |  | Makes it a toggle: aria-pressed in the bar, a checkbox item with a tick in the menu. |
| `iconOnly` | `boolean` | `false` | Only the icon in the bar, with a tooltip. |
| `disabled` | `boolean` | `false` | Shown but not runnable. |
| `tone` | `"default" \| "danger"` | `"default"` | Danger colors the item. |

### fitItems

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `fitItems(items, widths, width, moreWidth, gap)` | `Set<string>` |  | The fitting on its own: which ids fit in a width, reserving room for the More button once anything folds. |

## Behavior

- Item widths come from a hidden copy of the row, so fitting is exact and doesn't depend on what is currently showing; one ResizeObserver refits on every size change, including label changes like Sort: Priority to Sort: Updated.
- The first fit happens before the first paint and doesn't animate. Until then (server render) every item is present and the region clips.
- If the focused control folds away, focus moves to the More button rather than falling to the page.
- The More button only exists while something is folded, and its count says how many.

## Motion

- Folding items fade and scale to 0.9 with a 2px blur in 140ms; returning ones reverse it. Neighbors and the More button move on the snappy spring with layout animation, so the bar closes up instead of jumping.
- The folded count rolls digit by digit as items come and go. The menu grows from the button (scale 0.96, 160ms).
- Reduced motion swaps it all for short fades and a static count.

## Accessibility

- A toolbar with one tab stop and arrow-key roving over whatever is visible, More included. The menu has arrow keys, typeahead and Escape back to More.
- The More button's name includes the count. Toggles stay toggles in both places: aria-pressed in the bar, menuitemcheckbox in the menu.
