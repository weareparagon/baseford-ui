# Sidebar

App sidebar whose active pill springs between rows and whose counts roll.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sidebar
```

Source: [components/ui/sidebar.tsx](../components/ui/sidebar.tsx)

## Usage

```tsx
import Link from "next/link";



const pathname = usePathname();

<Sidebar value={pathname}>
  <SidebarContent aria-label="Maintenance">
    <SidebarGroup>
      <SidebarItem value="/inbox" render={<Link href="/inbox" />} icon={<Inbox />} count={unread}>
        Inbox
      </SidebarItem>
    </SidebarGroup>
    <SidebarGroup label="Your shops" collapsible>
      <SidebarItem value="/shops/hydraulics" render={<Link href="/shops/hydraulics" />}>Hydraulics</SidebarItem>
    </SidebarGroup>
  </SidebarContent>
  <SidebarFooter>
    <SidebarUser name="R. Okafor" description="Maintainer, Hangar 2" status="online" />
  </SidebarFooter>
</Sidebar>
```

## Props

### Sidebar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The active item's value. Pass your route so the pill follows navigation from anywhere. |
| `defaultValue` | `string \| null` | `null` | The active item when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when an item is pressed. |

### SidebarContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` | `"Main"` | Names the nav landmark it renders. Name it when a page has more than one nav. |

### SidebarGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` |  | The section's name, set as a small mono label. Omit for the first, unlabeled block. |
| `collapsible` | `boolean` | `false` | Lets the label fold the section away. |
| `open` | `boolean` |  | Controlled open state of a collapsible group. |
| `defaultOpen` | `boolean` | `true` | Initial open state of a collapsible group. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the group folds or unfolds. |
| `action` | `ReactNode` |  | A small control at the end of the label row, such as an add button. |

### SidebarItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Identifies the item; it is active when it equals the sidebar's value. |
| `icon` | `ReactNode` |  | A 16px icon, letter tile or avatar. |
| `count` | `number` |  | Rolls digit by digit when it changes and folds away at 0. |
| `trailing` | `ReactNode` |  | Anything else at the end of the row: a shortcut, a status dot, a chip. |
| `href` | `string` |  | Renders a link instead of a button. |
| `render` | `ReactElement` |  | Your router's link element, e.g. <Link href />. Props and behavior are merged onto it. |
| `disabled` | `boolean` | `false` | Dims the row and takes it out of the tab order and the arrow keys. |

### SidebarUser

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | The person's name. Initials are drawn from it when there is no avatar. |
| `description` | `string` |  | A second line: email, role or plan. Truncates first. |
| `avatar` | `string` |  | Image URL. A broken image falls back to initials at the same size. |
| `status` | `"online" \| "away" \| "busy" \| "offline"` |  | A presence dot on the avatar, also read out after the name. |
| `render` | `ReactElement` |  | Replace the button, or pass SidebarUser to a menu trigger's render prop to open an account menu. |

### SidebarHeader, SidebarFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `...props` | `ComponentProps<'div'>` |  | Fixed regions above and below the scrolling list. |

## Behavior

- A folded group that hides the current page puts a dot on its label, so the page is never lost behind a closed section.
- Folded groups stay in the DOM as hidden-until-found: the browser's find-in-page can search them and unfolds the group on a match.
- The list fades at its edges only when there is more to scroll to, so a short sidebar reads as complete.
- Long names truncate with an ellipsis; counts, icons and the chevron never shrink. At 1,000 and above, counts go compact (1.2K).
- The hover wash is for pointers only: touch rows light on press, and the rows grow to 44px on coarse pointers.

## Motion

- One active pill shared across every row by layoutId, sprung on the snappy spring (520/38), so selection travels instead of blinking.
- One hover wash follows the pointer on the follow spring (650/45); it fades in place on arrival instead of sweeping from the last row, and fades out in 150ms.
- Groups fold their height in 220ms on the in-out quart while the rows fade; the chevron turns 90° on the expo ease-out. Counts roll with NumberFlow and pop out at zero.
- Reduced motion: the pill and wash jump, the counts fade, and folding is instant. Presses still scale to 0.985.

## Accessibility

- SidebarContent is a labeled nav landmark; each labeled group is a role=group named by its label. The active row carries aria-current="page".
- Tab reaches every row; ↑ ↓ Home End also move between rows and group labels, skipping folded and disabled ones. Enter or Space folds a group.
- Group labels are real buttons with aria-expanded from the primitive. SidebarUser reads its presence after the name (", Online").
