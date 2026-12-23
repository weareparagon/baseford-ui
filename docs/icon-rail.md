# Icon Rail

Sidebar that folds to icons in place, with tooltips only when narrow.

```bash
npx shadcn@latest add weareparagon/baseford-ui/icon-rail
```

Source: [components/ui/icon-rail.tsx](../components/ui/icon-rail.tsx)

## Usage

```tsx
import Link from "next/link";


<IconRail value={pathname} defaultCollapsed={false}>
  <IconRailHeader mark={<Logo />} title="Orbitline" />
  <IconRailContent>
    <IconRailGroup>
      <IconRailItem value="/alerts" icon={<Inbox />} count={4} render={<Link href="/alerts" />}>Alerts</IconRailItem>
      <IconRailItem value="/spacecraft" icon={<Folder />} render={<Link href="/spacecraft" />}>Spacecraft</IconRailItem>
    </IconRailGroup>
  </IconRailContent>
  <IconRailFooter>
    <IconRailToggle />
  </IconRailFooter>
</IconRail>
```

## Props

### IconRail

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `collapsed` | `boolean` |  | Controlled narrow state. |
| `defaultCollapsed` | `boolean` | `false` | Initial narrow state when uncontrolled. |
| `onCollapsedChange` | `(collapsed: boolean) => void` |  | Called when the toggle or the shortcut folds the rail. Persist it here if you want it remembered. |
| `value` | `string \| null` |  | The active item's value, usually the current route. |
| `defaultValue` | `string \| null` | `null` | The active item when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when an item is pressed. |
| `shortcut` | `string \| false` | `"mod+b"` | Keyboard toggle; mod is ⌘ on Apple devices and Ctrl elsewhere. Ignored while typing in a field. |
| `expandedWidth` | `number` | `220` | Width in px with labels. |
| `collapsedWidth` | `number` | `48` | Width in px with icons only. |

### IconRailItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Identifies the item; it is active when it equals the rail's value. |
| `icon` (required) | `ReactNode` |  | The 16px icon, all that remains when narrow. |
| `children` (required) | `string` |  | The label, which also becomes the tooltip and accessible name when narrow. |
| `count` | `number` |  | Rolls when it changes. Narrow, it becomes a dot on the icon and the number moves into the tooltip. |
| `href` | `string` |  | Renders a link instead of a button. |
| `render` | `ReactElement` |  | Your router's link, e.g. <Link href />. |
| `disabled` | `boolean` | `false` | Dims the item and removes it from the tab order and arrow keys. |

### IconRailHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `mark` (required) | `ReactNode` |  | A logo or workspace tile, centered in a 32px cell that never moves. |
| `title` | `ReactNode` |  | Shown beside the mark when expanded. |

### IconRailGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | Section label. Narrow, it becomes a short hairline in the same row. |

### IconRailToggle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `collapseLabel` | `string` | `"Collapse"` | Visible label while expanded. |
| `expandLabel` | `string` | `"Expand sidebar"` | Accessible name and tooltip while narrow. |

### IconRailContent, IconRailFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `...props` | `ComponentProps<'nav' \| 'div'>` |  | The scrolling nav landmark (name it with aria-label) and the fixed bottom region. |

## Behavior

- Icons sit in fixed 32px cells and every row keeps its height, so folding only changes the width: nothing moves vertically and the eye stays on the icon it was on.
- Tooltips are disabled while expanded, where the label is already visible, and warm up as a group once narrow: the first waits 400ms, neighbors open on contact.
- The shortcut is ignored in inputs, textareas and contenteditable, and never fires on key repeat. Its keys show in the toggle row and its tooltip; they are hidden on touch.
- Long labels truncate; the tooltip always carries the full label.

## Motion

- Width eases over 260ms on the in-out quart. Labels fade and slide 4px toward their icons in 100ms on the way in, and return after a 70ms delay over 200ms so they arrive into space that exists.
- A toggle from the keyboard renders on the same frame; only pointer toggles animate.
- The active pill springs between items (snappy spring, 520/38), the hover wash follows the pointer (650/45), and counts roll with NumberFlow. Reduced motion makes the width change and pill instant.

## Accessibility

- The toggle is a button with aria-expanded, aria-controls pointing at the nav, and aria-keyshortcuts. Its name switches between Collapse and Expand sidebar.
- Labels stay in the DOM when narrow, so every item keeps its accessible name; tooltips also open on keyboard focus.
- The active item carries aria-current="page". ↑ ↓ Home End move between items; Tab still reaches each one.
