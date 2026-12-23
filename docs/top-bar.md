# Top Bar

Application header whose nav folds into a More menu as the bar narrows.

```bash
npx shadcn@latest add weareparagon/baseford-ui/top-bar
```

Source: [components/ui/top-bar.tsx](../components/ui/top-bar.tsx)

## Usage

```tsx
import {
  TopBar, TopBarBrand, TopBarNav, TopBarNavItem,
  TopBarSearch, TopBarActions,
} from "@/components/ui/top-bar";

<TopBar>
  <TopBarBrand href="/">Permits</TopBarBrand>
  <TopBarNav value={section}>
    <TopBarNavItem value="queue" href="/queue">Queue</TopBarNavItem>
    <TopBarNavItem value="applications" href="/applications">Applications</TopBarNavItem>
    <TopBarNavItem value="inspections" href="/inspections">Inspections</TopBarNavItem>
  </TopBarNav>
  <TopBarSearch placeholder="Search permits" onOpen={() => setPaletteOpen(true)} />
  <TopBarActions>
    <NotificationsButton />
    <AccountMenu />
  </TopBarActions>
</TopBar>
```

## Props

### TopBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A 44px header with a hairline under it. It is a size container, so its parts respond to the bar's width, not the viewport's. |

### TopBarBrand

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` |  | Makes the brand a link home. Without href or render it is plain, unfocusable text. |
| `render` | `ReactElement \| (props) => ReactElement` |  | Render as your router's link. |

### TopBarNav

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The current section. Pass it from your router. Controlled. |
| `defaultValue` | `string \| null` | `null` | Starting section when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when an item is pressed, in the bar or in the More menu. |
| `moreLabel` | `string` | `"More"` | Label of the button that holds the items that did not fit. |
| `aria-label` | `string` | `"Primary"` | Names the navigation landmark. |
| `children` (required) | `TopBarNavItem[]` |  | Direct children only: each one is measured, so do not wrap them. |

### TopBarNavItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Identifies the item. It is current when it equals the nav's value. |
| `href` | `string` |  | Makes the item a link. Without href or render it is a button. |
| `render` | `ReactElement \| (props) => ReactElement` |  | Render as your router's link. |
| `icon` | `ReactNode` |  | A 14px icon before the label. |
| `disabled` | `boolean` | `false` | Dimmed and not pressable, in the bar and in the menu. |

### TopBarSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `placeholder` | `string` | `"Search"` | The words in the field, and the button's accessible name. |
| `shortcut` | `string \| false` | `"k"` | A letter opens search with ⌘ or Ctrl held; a symbol such as "/" works alone unless a field has focus. False listens for nothing. |
| `align` | `"center" \| "end"` | `"end"` | Sit in the middle of the bar, or at the end before the actions. |
| `onOpen` | `() => void` |  | Called on press and on the shortcut. Open your palette here. |

### TopBarActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The cluster at the far end. It hugs the right edge whether or not a search precedes it. |

## Behavior

- Every nav item is measured in an invisible copy of the row; the ones that do not fit move into a More menu, last first, and come back as the bar widens. Nothing is ever clipped or scrolled sideways.
- The nav is the first thing to give: brand, search and actions keep their size. Under 640px of bar width the search field folds to an icon button with the same name and shortcut.
- When the current section is inside the menu, the indicator sits under More and the row in the menu carries the same mark on its side.
- TopBarSearch is a button dressed as a field, not an input: it opens your palette and never holds text, so there is no second search box to keep in sync.
- Before the first measure every item renders and the row clips, so the server HTML is already the right shape on a wide screen.

## Motion

- One 2px line for the whole nav glides to the current item on the snappy spring (stiffness 700, damping 60), moved and stretched with transforms only. It jumps on first paint and on resize.
- The More menu grows from its trigger over 150ms on the expo ease-out and leaves in 100ms; its chevron turns over in 150ms. Items and the search dip to 0.97 and 0.98 on press.
- The key cap dips to 0.9 and back in 160ms when the shortcut lands, so the bar visibly heard it. Reduced motion places the line without a glide and drops the dip and the menu's travel.

## Accessibility

- A header containing a labelled nav landmark. The current item has aria-current="page" in the bar and in the menu; the indicator is decoration.
- Items are links or buttons in the normal tab order. More is a menu button: arrows move, typing jumps, Escape closes and returns focus to it.
- The search button exposes its shortcut through aria-keyshortcuts. A bare-key shortcut never fires while a field has focus.
- On touch, every 28px control borrows the bar's full 44px height as its target.
