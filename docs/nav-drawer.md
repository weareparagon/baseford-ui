# Nav Drawer

Left navigation drawer that swipes away and drills into sections on glove-sized rows.

```bash
npx shadcn@latest add weareparagon/baseford-ui/nav-drawer
```

Source: [components/ui/nav-drawer.tsx](../components/ui/nav-drawer.tsx)

## Usage

```tsx
import {
  NavDrawer, NavDrawerTrigger, NavDrawerContent, NavDrawerHeader, NavDrawerTitle,
  NavDrawerBody, NavDrawerItem, NavDrawerSection, NavDrawerFooter, NavDrawerUser, NavDrawerSync,
} from "@/components/ui/nav-drawer";

<NavDrawer value={pathname} onValueChange={(v) => router.push(v ?? "/")}>
  <NavDrawerTrigger aria-label="Open menu"><MenuIcon /></NavDrawerTrigger>
  <NavDrawerContent>
    <NavDrawerHeader>
      <NavDrawerTitle>Depot 4 maintenance</NavDrawerTitle>
    </NavDrawerHeader>
    <NavDrawerBody>
      <NavDrawerItem value="/route" count={5}>Today's route</NavDrawerItem>
      <NavDrawerSection value="work-orders" label="Work orders">
        <NavDrawerItem value="/wo/mine" count={7}>Assigned to me</NavDrawerItem>
        <NavDrawerItem value="/wo/shift">Due this shift</NavDrawerItem>
      </NavDrawerSection>
    </NavDrawerBody>
    <NavDrawerFooter>
      <NavDrawerUser name="M. Reyes" detail="Inspector" />
      <NavDrawerSync state="offline" pending={3} />
    </NavDrawerFooter>
  </NavDrawerContent>
</NavDrawer>
```

## Props

### NavDrawer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Controlled open state. Pair with onOpenChange. |
| `defaultOpen` | `boolean` | `false` | Open on first render when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the drawer opens or closes, including by swipe, Escape and choosing an item. |
| `value` | `string \| null` |  | The current page's item value. Pass it from your router. |
| `defaultValue` | `string \| null` | `null` | Starting current item when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when an item is pressed. |
| `path` | `string[]` |  | The sections drilled into, outermost first. Controlled. |
| `defaultPath` | `string[]` | `[]` | Starting drill-in path when uncontrolled. |
| `onPathChange` | `(path: string[]) => void` |  | Called on every push and pop. |
| `closeOnSelect` | `boolean` | `true` | Close after an item is chosen. |
| `resetOnClose` | `boolean` | `true` | Return to defaultPath once the close has finished. |
| `modal` | `boolean \| "trap-focus"` | `true` | Use "trap-focus" when rendering into a container so the page behind is not scroll-locked. |

### NavDrawerContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Render into this element instead of document.body. Backdrop and panel become absolute to it. |
| `width` | `number` | `304` | Panel width in px. It always leaves 48px of the page to tap. |
| `initialFocus` | `RefObject \| function` |  | Where focus lands on open. Defaults to the first control. |
| `finalFocus` | `RefObject \| function` |  | Where focus returns on close. Defaults to the trigger. |

### NavDrawerHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `showCloseButton` | `boolean` | `true` | The 44px close button at the end. |
| `closeLabel` | `string` | `"Close menu"` | Accessible name of the close button. |

### NavDrawerBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `"Menu"` | Names the nav landmark and the back row of first-level sections. |

### NavDrawerItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique across the drawer. Matching NavDrawer's value marks it current. |
| `href` | `string` |  | Makes the row a link. |
| `render` | `ReactElement` |  | Your router's Link; the row's props are merged onto it. |
| `icon` | `ReactNode` |  | Icon before the label, drawn at 18px. |
| `count` | `number` |  | Open items behind the destination. Hidden at 0, capped at 999+. |
| `trailing` | `ReactNode` |  | Anything else at the end of the row. |
| `disabled` | `boolean` | `false` | Dims the row and removes it from arrow-key movement. |

### NavDrawerSection

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique among siblings. Its entry in path. |
| `label` (required) | `string` |  | Row text, the pushed pane's heading, and the back row of sections inside it. |
| `icon` | `ReactNode` |  | Icon before the label. |
| `count` | `number` |  | Total open items inside. |
| `active` | `boolean` |  | Marks that the current page is inside. Worked out from the items written inside when omitted. |
| `children` (required) | `ReactNode` |  | The pushed pane: items, groups and further sections. |

### NavDrawerGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | A small heading over a run of rows. |

### NavDrawerUser

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | The signed-in person. |
| `detail` | `string` |  | Role, crew or badge under the name. |
| `initials` | `string` |  | Avatar letters. Defaults to the name's initials. |
| `children` | `ReactNode` |  | A control at the end, such as sign out. |

### NavDrawerSync

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `state` (required) | `"synced" \| "syncing" \| "offline" \| "failed"` |  | Each state has its own mark and sentence. |
| `label` | `string` |  | Overrides the sentence, e.g. "Synced 14:02Z". |
| `pending` | `number` |  | Changes waiting to upload, shown in every state but synced. |
| `children` | `ReactNode` |  | An action at the end, such as a retry button. |

## Behavior

- Sections push a full pane instead of unfolding in place, so every level keeps 48px rows and its own scroll position; the pane underneath stays mounted and comes back where it was left.
- A section row shows a dot when the current page is somewhere inside it, found by reading the items written inside (or set with active when they are wrapped).
- Choosing an item closes the drawer and, once the close has finished, the stack returns to defaultPath so the next open starts at the top.
- Long labels wrap rather than truncate; the panel never covers the last 48px of the screen, so there is always page to tap.
- NavDrawerTitle, NavDrawerDescription, NavDrawerTrigger and NavDrawerFooter pass through to the primitive or a plain element; the footer pads for the home indicator.

## Motion

- The panel slides from the left over 320ms on the drawer curve, follows a swipe 1:1 with the backdrop fading in step, and a fast flick shortens the 240ms exit.
- Drilling in brings the new pane from the right on the soft spring (stiffness 520, damping 52) while the old one steps back 25% and fades; going back reverses it.
- Arrow-key and Enter moves between panes render on the same frame. Chevrons nudge 2px on press; rows press to 0.985.
- Reduced motion: the panel and panes fade in 120 to 150ms with no travel, and the syncing mark stops turning.

## Accessibility

- A modal dialog from the drawer primitive: focus is trapped, Escape and the backdrop close it, and focus returns to the trigger.
- The panes sit in a nav landmark. Up, Down, Home and End move between rows, Right opens a section, Left goes back; panes that are not on top are inert.
- Drilling in moves focus to the back row (named Back to and the parent); going back returns it to the section row that was opened, which carries aria-expanded.
- The current item has aria-current=page plus a bar and weight change; sync states pair an icon with words in a status region.
