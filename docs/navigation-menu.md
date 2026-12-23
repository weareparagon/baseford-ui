# Navigation Menu

Product navigation whose one panel resizes and slides between sections instead of reopening.

```bash
npx shadcn@latest add weareparagon/baseford-ui/navigation-menu
```

Source: [components/ui/navigation-menu.tsx](../components/ui/navigation-menu.tsx)

## Usage

```tsx
import {
  NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuTrigger,
  NavigationMenuContent, NavigationMenuGroup, NavigationMenuLink, NavigationMenuFeatured,
} from "@/components/ui/navigation-menu";

<NavigationMenu aria-label="Main">
  <NavigationMenuList>
    <NavigationMenuItem>
      <NavigationMenuTrigger>Work</NavigationMenuTrigger>
      <NavigationMenuContent>
        <NavigationMenuGroup label="Execute">
          <NavigationMenuLink href="/work-orders" icon={<Inbox />} description="Open and awaiting parts" active>
            Work orders
          </NavigationMenuLink>
          <NavigationMenuLink href="/inspections" icon={<Search />}>Inspections</NavigationMenuLink>
        </NavigationMenuGroup>
        <NavigationMenuFeatured href="/handover" eyebrow="Due 0600Z" title="Shift handover" action="Review handover" />
      </NavigationMenuContent>
    </NavigationMenuItem>
    <NavigationMenuItem>
      <NavigationMenuLink href="/reports">Reports</NavigationMenuLink>
    </NavigationMenuItem>
  </NavigationMenuList>
</NavigationMenu>
```

## Props

### NavigationMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The open item, with onValueChange. Uncontrolled by default. |
| `delay` | `number` | `50` | Hover-intent: milliseconds the pointer must rest on a trigger before its panel opens. |
| `closeDelay` | `number` | `50` | Milliseconds before closing after the pointer leaves. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | How the panel lines up with the open trigger. |
| `sideOffset` | `number` | `8` | Gap between bar and panel. The gap stays hoverable. |
| `container` | `HTMLElement \| RefObject` |  | Where the panel is portaled. |

### NavigationMenuList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The row of items. Scrolls sideways when it is wider than its container. |

### NavigationMenuItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | Identifies the item when the root is controlled. |

### NavigationMenuTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `disabled` | `boolean` | `false` | Skips the trigger. |

### NavigationMenuContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A row of groups; stacks into one column below 640px. Set widths on the groups. |

### NavigationMenuGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `ReactNode` |  | A quiet heading that names the group. |
| `className` | `string` |  | 212px wide by default; set another width here. |

### NavigationMenuLink

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` (required) | `string` |  | Use render to supply your router's link. |
| `active` | `boolean` | `false` | Marks the current page: aria-current, the signal mark, stronger text. |
| `icon` | `ReactNode` |  | A 16px icon. Panel links only. |
| `description` | `ReactNode` |  | A second line, clamped to two. Panel links only. |
| `meta` | `ReactNode` |  | A short value at the end of the row, such as an open count. |
| `closeOnClick` | `boolean` | `true` | Close the panel when the link is followed. |

### NavigationMenuFeatured

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | What is being pointed at. |
| `eyebrow` | `ReactNode` |  | A mono label above the title. |
| `description` | `ReactNode` |  | One or two quiet lines. |
| `action` | `ReactNode` | `"Open"` | The call to action at the bottom, with an arrow. |
| `href` (required) | `string` |  | The whole column is one link. |

## Behavior

- All triggers share one popup. Moving to another section resizes it and slides the content across rather than closing and reopening.
- Opens on hover after a 50ms rest, on click, and from the keyboard; the gap under the bar stays hoverable so the pointer can travel into the panel.
- When the bar is wider than its container it scrolls sideways and brings the open trigger into view. Below 640px a panel becomes one full-width column and scrolls if it is taller than the screen.
- A link placed directly in the list looks like a trigger and carries the current-page mark.

## Motion

- The panel grows from its trigger (scale 0.96, 4px) and then animates width, height and position over 200ms on the expo ease-out; it leaves in 120ms.
- Content slides 24px toward the side you came from as the next section arrives from the other.
- One highlight glides between open triggers on the snappy spring instead of each trigger fading.
- Reduced motion keeps the fades and removes the slide, the resize animation and the glide.

## Accessibility

- A nav landmark: name it with aria-label. Triggers are buttons with aria-expanded.
- Arrow keys move along the bar, Enter or Space opens a section, Tab enters the open panel, arrow keys move between its links, Escape closes and returns focus to the trigger.
- The current page is exposed with aria-current, and marked by a shape and weight as well as the signal color.
