# Switch

Sprung thumb that stretches while held, and waits on async saves in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/switch
```

Source: [components/ui/switch.tsx](../components/ui/switch.tsx)

## Usage

```tsx
import { Switch } from "@/components/ui/switch";

<Switch label="Auto-book passes" description="Take ground station slots as they open" defaultChecked />

// Return a promise: it moves now, spins while it waits, and moves back if it fails.
<Switch
  label="Battery protection"
  checked={enabled}
  onCheckedChange={async (next) => {
    await api.spacecraft.update("OL-07", { batteryProtection: next });
    setEnabled(next);
  }}
  onError={() => setError("Couldn’t save. Try again.")}
/>
```

## Props

### Switch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` |  | Controlled state. |
| `defaultChecked` | `boolean` | `false` | Uncontrolled initial state. |
| `onCheckedChange` | `(checked: boolean) => void \| Promise<unknown>` |  | Called with the next state. Return a promise to get the optimistic, spinner-in-thumb, revert-on-failure behavior. |
| `onError` | `(error: unknown) => void` |  | Called when the returned promise rejects, after the switch has moved back. |
| `loading` | `boolean` | `false` | Spinner in the thumb and input ignored, for state you load yourself. |
| `label` | `ReactNode` |  | Row label on the left; the whole row is the target. |
| `description` | `ReactNode` |  | Secondary line under the label, linked as the description. |
| `size` | `"sm" \| "md"` | `"md"` | 28×16 or 36×20 track. |
| `icons` | `boolean` | `false` | A tick and a ring inside the track, so state doesn't rely on position alone. |
| `disabled` | `boolean` | `false` | Dims the row and removes it from the tab order. |
| `readOnly` | `boolean` | `false` | Shows the state without allowing a change. |
| `name` | `string` |  | Form field name for the hidden input. |
| `className` | `string` |  | Applied to the row when there is a label, otherwise to the track. |

## Behavior

- An async onCheckedChange moves the thumb on the same frame, ignores further presses while it waits, and moves back if the promise rejects.
- The spinner stays hidden for the first 150ms, so fast saves never flash it, and once shown stays at least 300ms.
- The thumb keeps its color contrast in both states: raised on the gray track when off, inverted with the track when on.
- Long labels and descriptions wrap on the left; the track stays pinned to the first line.

## Motion

- The thumb slides on the snappy spring (520/38) and grows 4px (3px at sm) toward the middle while pressed, by pointer or held Space.
- Track color eases over 200ms on the expo curve; the spinner scales in from 0.6 over 160ms.
- Reduced motion moves the thumb and changes color instantly and keeps the spinner's fade.

## Accessibility

- role=switch with aria-checked; Space and Enter toggle, and the label and description are wired to it.
- aria-busy while a save is in flight. Announce failures in your own message, as in the demo's role=alert line.
- The standalone track grows a 44×44px touch target at both sizes; in a row the whole label is the target.
