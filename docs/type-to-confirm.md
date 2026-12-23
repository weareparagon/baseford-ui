# Type to Confirm

Type the exact name to unlock a destructive action; the padlock opens on match.

```bash
npx shadcn@latest add weareparagon/baseford-ui/type-to-confirm
```

Source: [components/ui/type-to-confirm.tsx](../components/ui/type-to-confirm.tsx)

## Usage

```tsx
import { TypeToConfirm } from "@/components/ui/type-to-confirm";

<TypeToConfirm
  resource="VMC-07"
  action="Retire machine"
  onConfirm={() => api.machines.retire("VMC-07")}
  onCancel={() => setOpen(false)}
/>
```

## Props

### TypeToConfirm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `resource` (required) | `string` |  | The exact text to type. Compared character for character. |
| `action` | `string` | `"Delete"` | The verb on the button. |
| `onConfirm` (required) | `() => void \| Promise<unknown>` |  | Runs on an exact match. A promise shows a spinner; a rejection shows the error and allows another try. |
| `onCancel` | `() => void` |  | Shows a Cancel button. |
| `cancelLabel` | `string` | `"Cancel"` | Cancel's label. |
| `label` | `ReactNode` |  | Replaces “To confirm, type … below”. |
| `confirmedLabel` | `string` | `"Done"` | The button's label after onConfirm resolves. |
| `errorText` | `ReactNode` |  | Shown when onConfirm rejects. Defaults to a sentence naming the action and resource. |
| `value` | `string` |  | Controlled typed text. |
| `defaultValue` | `string` | `""` | Uncontrolled initial text. |
| `onValueChange` | `(value: string) => void` |  | Called as they type. |
| `disabled` | `boolean` | `false` | Locks the whole block. |
| `autoFocus` | `boolean` | `false` | Focus the field on mount, for when it opens in place. |

### useTypeToConfirm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(resource, typed)` | `(resource: string, typed: string) => { matched, progress, hint }` |  | The matching logic alone: exact match, how much is right so far (0–1), and a space or case hint for near misses. |

## Behavior

- Only an exact match unlocks. A stray space or the wrong capitals get a specific hint instead of silence.
- The locked button stays focusable and pressable: pressing it, or Enter in the field, says what's missing and returns focus to the field.
- Paste is allowed, and autocorrect, autocapitalize and spellcheck are off so phones don't rewrite the name.
- Hints share the button row and the labels share one cell, so nothing shifts as the state changes. The field is read-only while the action runs.

## Motion

- A hairline under the field grows with the correctly typed prefix and pulls back to where a typo starts, 200ms on the expo ease-out; it turns danger on a match.
- On a match the padlock's shackle lifts out of its body on the bouncy spring while the button fills with danger over 200ms.
- Hints rise 3px and fade in over 180ms. Reduced motion keeps the color change and fades, and sets the shackle and hairline without travel.

## Accessibility

- A real form with a visible label naming the text to type; Enter submits.
- The locked button uses aria-disabled rather than disabled, so it stays reachable and explains itself.
- Hints are a polite status linked to the field with aria-describedby; a failure is an alert. The button carries aria-busy while running.
