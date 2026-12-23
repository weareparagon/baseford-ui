# Avatar Group

Overlapping faces with true cutouts that fan apart and open the full list.

```bash
npx shadcn@latest add weareparagon/baseford-ui/avatar-group
```

Source: [components/ui/avatar-group.tsx](../components/ui/avatar-group.tsx)

## Usage

```tsx
import { AvatarGroup } from "@/components/ui/avatar-group";

<AvatarGroup
  label="Viewing now"
  people={[
    { name: "Rosa Okafor", status: "online", meta: "Shift lead · Editing" },
    { name: "Jonas Lindqvist", meta: "Operator · Viewing" },
    { name: "Kenji Tanaka", meta: "Maintainer · Idle 4m" },
  ]}
/>
```

## Props

### AvatarGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `people` (required) | `{ id?, name, src?, status?, meta? }[]` |  | Everyone in the group, in order. The first face sits on top. |
| `max` | `number` | `4` | Most circles drawn, the +N chip included. One extra person is shown instead of a "+1". |
| `size` | `"xs" \| "sm" \| "md" \| "lg"` | `"sm"` | 20, 24, 32 or 40px faces. The overlap is 30% of the size. |
| `label` | `string` | `"People"` | What the group is. Titles the list and starts the button's accessible name. |
| `loading` | `boolean` | `false` | Three placeholder faces, overlapped the same way, while people load. |
| `empty` | `ReactNode` | `null` | Rendered when the list is empty. |
| `open` | `boolean` |  | Controls the list popover. |
| `defaultOpen` | `boolean` | `false` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the list opens or closes. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Where the popover and tooltips portal. Defaults to document.body. |

## Behavior

- Each overlap is a hole punched through the face beneath, not a ring in the page color, so the stack looks right on cards, hover washes and photos.
- The whole stack is one button that opens everyone, with each person's meta beside them, so touch and keyboard users get the names the tooltips give on hover.
- The +N chip lists who it hides in its tooltip ("Theo, Priya and 2 more") and its count rolls as people come and go.
- People joining slot in with the others sliding over; people leaving fold away and the gap closes. Nothing jumps.

## Motion

- On hover or focus the faces fan 3px apart from the middle over 200ms (ease-out-quart), and the cutouts travel with them, driven by one registered CSS property so it reverses cleanly.
- One tooltip for the whole stack glides from face to face in 200ms instead of closing and reopening; the label cross-fades with a 2px blur.
- Arrivals pop from 0.5 scale on the pop spring; departures fade in 125ms; the rest move on layout. Reduced motion keeps short fades only.

## Accessibility

- A native button named "Viewing now: R. Okafor, J. Lindqvist and 5 others" that opens a popover titled with the label.
- Faces inside are decorative; the popover list carries each name, meta and presence.
- Escape closes the list and returns focus to the stack. Tooltips are disabled while the list is open.
