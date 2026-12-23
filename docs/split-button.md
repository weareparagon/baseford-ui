# Split Button

Main action plus a chevron menu; the choice can become the main action.

```bash
npx shadcn@latest add weareparagon/baseford-ui/split-button
```

Source: [components/ui/split-button.tsx](../components/ui/split-button.tsx)

## Usage

```tsx
import { SplitButton } from "@/components/ui/split-button";

// Menu mode: the rows are related actions.
<SplitButton
  onClick={saveEntry}
  actions={[
    { value: "handover", label: "Save as handover item", onSelect: saveHandover },
    { value: "discard", label: "Discard entry", danger: true, onSelect: discard },
  ]}
>
  Save entry
</SplitButton>

// Select mode: the chosen row becomes the main action.
<SplitButton value={timing} onValueChange={setTiming} onClick={(t) => dispatchCrew(t)} actions={timings} />
```

## Props

### SplitButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `actions` (required) | `SplitButtonAction[]` |  | The menu rows: { value, label, description?, icon?, shortcut?, disabled?, danger?, onSelect? }. |
| `children` | `ReactNode` |  | The main label in menu mode. |
| `icon` | `ReactNode` |  | Icon before the main label. In select mode the chosen action's icon wins. |
| `onClick` | `(value?: string) => void` |  | Runs the main action; in select mode it receives the chosen value. |
| `value / defaultValue` | `string` |  | Turns on select mode, controlled or not. Choosing a row makes it the main action instead of running it. |
| `onValueChange` | `(value: string) => void` |  | Called when the chosen action changes. |
| `variant` | `"primary" \| "secondary"` | `"primary"` | Filled with the foreground color, or bordered. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. |
| `loading` | `boolean` | `false` | Blocks both halves; a spinner covers the label after 150ms without changing width. |
| `disabled` | `boolean` | `false` | Disables both halves. |
| `menuLabel` | `string` | `"More options"` | Accessible name of the chevron: say what it chooses ("Choose dispatch timing"). |
| `container` | `HTMLElement \| null` |  | Where the menu portals to. Defaults to the body. |

## Behavior

- In select mode every label shares one grid cell, so the main button is as wide as the longest choice and switching never shifts the row.
- After choosing a new strategy, focus moves to the main button rather than the chevron, so the next Enter runs what you just picked.
- The menu is anchored to the whole split button: it is at least as wide, aligns to its end edge and flips above when there's no room below.
- Danger rows collect at the bottom after a separator, in the danger color.

## Motion

- The menu grows from the chevron corner: 0.96 scale and 4px up to rest in 180ms on the expo ease-out, out in 120ms. The chevron turns 180° in 200ms while it's open.
- A new choice replaces the label in place: the old one leaves 7px up with a 3px blur as the new one arrives from below, 240ms. The radio tick draws its stroke in 300ms.
- Pressing either half scales the whole control to 0.98 so the seam never opens. Reduced motion keeps short crossfades and drops travel, blur, rotation and the tick draw.

## Accessibility

- A group of two native buttons: the action, and a chevron with its own label, aria-haspopup and aria-expanded from the Base UI menu.
- Arrow keys move through rows, typing jumps to a label, Escape closes and returns focus to the chevron.
- Select mode uses menuitemradio rows with aria-checked, so the current strategy is announced.
