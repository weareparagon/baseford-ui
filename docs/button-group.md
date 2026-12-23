# Button Group

Attached buttons with hairlines between and one hover wash that glides.

```bash
npx shadcn@latest add weareparagon/baseford-ui/button-group
```

Source: [components/ui/button-group.tsx](../components/ui/button-group.tsx)

## Usage

```tsx
import { ButtonGroup } from "@/components/ui/button-group";



<ButtonGroup aria-label="File actions">
  <Button size="sm" leadingIcon={<Link />}>Share</Button>
  <Button size="sm" leadingIcon={<Download />}>Export</Button>
  <Menu.Root>
    <Menu.Trigger render={<IconButton size="sm" label="More file actions"><MoreH /></IconButton>} />
    {/* …menu */}
  </Menu.Root>
</ButtonGroup>
```

## Props

### ButtonGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Side by side, or stacked (zoom controls, map tools). |
| `aria-label` | `string` |  | Names the group for screen readers: "Zoom", "Pages". |
| `children` (required) | `ReactNode` |  | Secondary or ghost Buttons, IconButtons, or a menu trigger rendered as one. Hairlines are inserted between them. |

## Behavior

- The group draws the border, the shadow and the hairlines; Button and IconButton notice they're inside it (a data-slot on the group) and flatten into segments, so no border doubles up and only the outer corners are rounded.
- Corner radius follows the buttons' size: small buttons get a 6px group, others 8px.
- An open menu keeps the wash under its trigger while the pointer is in the menu, and lets it go when the menu closes.
- Disabled segments are skipped by the wash and keep their place, so the group never changes shape.
- Primary and danger buttons aren't meant to be attached; for a main action with alternatives use Split Button.

## Motion

- One wash, inset 3px, follows the pointer between segments on the follow spring (stiffness 650, damping 45). It appears in place rather than sliding in from wherever it last was, and fades out over 150ms.
- Pressing shrinks the wash to 0.94 in 80ms and the pressed segment's content to 0.95, so the group reads as pushed without the whole button scaling and tearing the border.
- On touch, the wash appears under the finger as press feedback. Reduced motion keeps the wash but moves it instantly and drops the press scale.

## Accessibility

- role=group with an aria-label; each segment stays its own tab stop, because the buttons do different things.
- Focus rings are drawn inset on segments so they aren't clipped by, or overlap, their neighbors.
- Hairlines and the wash are aria-hidden decoration.
