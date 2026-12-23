# Breadcrumbs

A trail that folds its middle into a menu to fit its width.

```bash
npx shadcn@latest add weareparagon/baseford-ui/breadcrumbs
```

Source: [components/ui/breadcrumbs.tsx](../components/ui/breadcrumbs.tsx)

## Usage

```tsx
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

<Breadcrumbs
  items={[
    { label: "Lathework", href: "/" },
    { label: "Engineering", href: "/engineering" },
    { label: "Platform", href: "/engineering/platform" },
    { label: "billing-api", href: "/engineering/platform/billing-api" },
    { label: "VMC-05 tool break, 24 Nov.md" },
  ]}
  renderLink={(props) => <Link {...props} />}
/>
```

## Props

### Breadcrumbs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `{ label: string; href?: string; icon?: ReactNode }[]` |  | From the root to the current page. The last item is marked as the current page and isn't a link. |
| `separator` | `"chevron" \| "slash"` | `"chevron"` | What sits between items. Always hidden from screen readers. |
| `maxItems` | `number \| "auto"` | `"auto"` | "auto" folds middle items into a menu when the trail doesn't fit; a number folds whenever there are more items than that. |
| `itemsAfterCollapse` | `number` | `2` | With a numeric maxItems, how many items stay visible after the fold, the current page included. |
| `maxItemWidth` | `number` | `180` | Longest a label may draw, in px, before it truncates and offers its full text in a tooltip. |
| `size` | `"sm" \| "md"` | `"md"` | 24px or 28px tall crumbs. |
| `renderLink` | `(props, item) => ReactElement` |  | Render crumbs and folded items with your router's Link. Receives href, className, children and onClick. |
| `onItemClick` | `(item, index, event) => void` |  | Called when a crumb or folded item is chosen. Call event.preventDefault() to handle navigation yourself. |

## Behavior

- Fitting is measured against an invisible copy of the whole trail, so resizing never makes it flicker between folded and unfolded; the oldest middle items fold first.
- When space is really tight everything between the root and the current page folds, and only then do the root and the current page truncate: where you are outranks how you got there.
- Truncated labels show their full text in a tooltip on hover and focus. Labels that fit never get one.
- Folded items open as a menu, each indented one step deeper than the last so it still reads as a path.

## Motion

- A crumb added by going deeper slides in 6px from the one before it with a 2px blur that clears, 240ms on the expo ease-out; crumbs dropped by going back fade out in 100ms.
- The folded menu grows from the ellipsis in 180ms and one highlight springs between its rows (650/45), jumping for arrow keys.
- Reduced motion keeps 150ms fades and drops travel, blur and scale.

## Accessibility

- A nav labeled Breadcrumb around an ordered list; the current page carries aria-current="page". Separators and icons are aria-hidden.
- The ellipsis is a button named “Show 5 more levels” that opens a Base UI menu of links with arrow keys, typeahead and Escape back to the trigger.
- Truncation is visual only: the full label is always in the accessible name.
