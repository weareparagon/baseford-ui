# Button

Four variants, three sizes, and a loading state that never changes width.

```bash
npx shadcn@latest add weareparagon/baseford-ui/button
```

Source: [components/ui/button.tsx](../components/ui/button.tsx)

## Usage

```tsx
import { Button } from "@/components/ui/button";

<Button variant="primary" loading={saving} loadingText="Saving…" onClick={save}>
  Save changes
</Button>

// The same look on a link, keeping link semantics.
<Button variant="ghost" render={<a href="/logs" />} trailingIcon={<ArrowUpRight />}>
  Build logs
</Button>
```

## Props

### Button

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "ghost" \| "danger"` | `"secondary"` | Primary fills with the foreground color; keep it to one per view. Danger is for destructive actions only. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. Small buttons extend their hit area to 44px on touch screens. |
| `leadingIcon` | `ReactNode` |  | Icon before the label. The padding on that side tightens by 2px so it sits optically centered. |
| `trailingIcon` | `ReactNode` |  | Icon after the label: a chevron, an arrow, an external-link mark. |
| `loading` | `boolean` | `false` | Blocks presses immediately and keeps focus; the spinner appears after 150ms and stays at least 400ms. |
| `loadingText` | `string` |  | Replaces the label while loading. Room for the longer of the two is reserved up front. |
| `render` | `ReactElement` |  | Render as another element, usually a link. It takes the look and content but keeps its own semantics; loading and disabled are ignored. |
| `disabled` | `boolean` | `false` | Not available. Removed from the tab order and shown at half opacity. |

### buttonVariants

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `ButtonVariant` | `"secondary"` | Returns the class string, for giving the look to an element you render yourself. |
| `size` | `ButtonSize` | `"md"` | Same sizes as the component. |
| `leading / trailing` | `boolean` | `false` | Tighten the padding on the side that holds an icon. |

### Spinner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `...props` | `ComponentProps<'svg'>` |  | The busy glyph used inside the button: a faint track with a turning arc. Takes its size from a parent svg rule or width/height. |

### useBusyDisplay

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `loading` (required) | `boolean` |  | Returns whether a busy indicator should be visible right now. |
| `delay / minimum` | `number` | `150 / 400` | Milliseconds before it shows, and the least time it stays once shown. |

## Behavior

- Loading and loadingText are laid out in the same grid cell as the label, so the button is as wide as the longer of the two before, during and after.
- Presses are refused the moment loading turns on, but the spinner waits 150ms: a quick save never flashes, and a slow one holds the spinner for at least 400ms so it can't flicker.
- A busy button does not look disabled. It keeps its color, shows a progress cursor and stops reacting to presses.
- With render, the element keeps its own role: a link stays a link for screen readers and middle-click, and loading and disabled are dropped because a link either goes somewhere or shouldn't exist.
- Inside a ButtonGroup, secondary and ghost buttons flatten into segments (no border, shadow or scale) and their content squashes on press instead.

## Motion

- Press scales to 0.97 in 75ms and releases over 150ms on the soft quart ease-out. Busy buttons don't scale.
- Going busy, the label leaves 6px upward with a 2px blur while the spinner row arrives from 6px below, 220ms on the expo ease-out; it reverses when loading ends.
- The spinner turns once every 700ms. Reduced motion keeps a 150ms crossfade, drops travel and blur, and the global rule stills the spinner into a static arc beside the loading text.

## Accessibility

- A native button from the Base UI primitive, with type=button by default.
- While loading it stays focusable with aria-disabled and aria-busy, so keyboard focus is never dropped to the page.
- With loadingText, the idle label is hidden from the accessible name, which becomes the loading text; without it the name stays the label.
