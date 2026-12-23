# Key-Value List

Details-panel pairs with copy, in-place edit and a wash that marks what changed.

```bash
npx shadcn@latest add weareparagon/baseford-ui/key-value-list
```

Source: [components/ui/key-value-list.tsx](../components/ui/key-value-list.tsx)

## Usage

```tsx
import { KeyValue, KeyValueList, KeyValueStatus } from "@/components/ui/key-value-list";

<KeyValueList>
  <KeyValue label="Pass ID" mono truncate="middle" copyValue={pass.id}>
    {pass.id}
  </KeyValue>
  <KeyValue label="Status">
    <KeyValueStatus tone="success">Nominal</KeyValueStatus>
  </KeyValue>
  <KeyValue label="Operating note" onSave={(next) => updateSpacecraft({ note: next })}>
    {spacecraft.note}
  </KeyValue>
</KeyValueList>
```

## Props

### KeyValueList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `divided` | `boolean` | `true` | Hairlines between rows. |
| `labelWidth` | `number` | `128` | Label column width in px. Under a 384px container, labels stack above values. |

### KeyValue

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | The term. Also names the row's copy and edit buttons. |
| `children` | `ReactNode` |  | The value. Empty shows a faint dash read out as “Not set”. |
| `copyValue` | `string` |  | Shows a copy button beside the value that copies this text. |
| `mono` | `boolean` | `false` | Monospace for IDs, hashes and hostnames. |
| `truncate` | `"end" \| "middle" \| "none"` | `"end"` | “middle” keeps the last six characters of a long string visible; “none” wraps. |
| `href` | `string` |  | Makes the value a link; http(s) links get an arrow and open in a new tab. |
| `onSave` | `(next: string) => void \| Promise<unknown>` |  | Makes the value editable. Resolve to close; reject to keep the field open with “Couldn’t save”. |
| `editValue` | `string` |  | The raw text to edit when children isn't a plain string. |
| `validate` | `(draft: string) => string \| null` |  | Return a message to block the save and show it under the field. |
| `emptyLabel` | `string` | `"Not set"` | What screen readers hear for an empty value. |

### KeyValueStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `"neutral" \| "success" \| "warning" \| "danger" \| "info"` | `"neutral"` | Dot color. Always paired with the word. |
| `live` | `boolean` | `false` | A soft ring pulses on the dot while the state is still changing. |

## Behavior

- Copy and edit buttons sit right after the value, appear on row hover or focus, and are always visible on touch; they never shift the value when they appear.
- Editing swaps the value for a field of the same height with the text selected. Enter or clicking away saves, Escape cancels, and focus returns to the pencil either way. An unchanged value closes without saving.
- A rejected save keeps the draft and says “Couldn’t save. Try again.” under the field; a validate message blocks the save before any request.
- Long IDs truncate in the middle so both the prefix and the distinguishing tail stay readable; the full value is in the title and on the clipboard.

## Motion

- After a copy the value washes like a text selection, and after a save it washes green, then fades over 900ms on the quart ease-out: it points at exactly what changed.
- The copy icon pops to a tick on the pop spring and the tick draws in 280ms; errors slide 2px in over 180ms. Nothing shakes.
- The saving spinner waits 120ms before fading in so quick saves never flash it. Reduced motion keeps the washes and fades, drops scale, blur and the path draw.

## Accessibility

- A real dl with dt and dd pairs; rows stack on narrow containers without changing reading order.
- Copy and edit are buttons named after the row (“Copy deployment id”, “Edit owner”); copy results are announced in a polite live region.
- The edit field is labeled by the row's label, marked aria-invalid with its error linked by aria-describedby, and aria-busy while saving.
