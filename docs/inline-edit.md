# Inline Edit

Text that becomes an input in place, saves optimistically, then draws a tick.

```bash
npx shadcn@latest add weareparagon/baseford-ui/inline-edit
```

Source: [components/ui/inline-edit.tsx](../components/ui/inline-edit.tsx)

## Usage

```tsx
import { InlineEdit } from "@/components/ui/inline-edit";

<InlineEdit
  label="Location"
  defaultValue="Hangar 2 · Bay 3"
  validate={(v) => (v ? undefined : "Enter a hangar and bay")}
  onSave={(location) => api.workOrders.update(id, { location })}
/>

// Set type on className; both states inherit it.
<InlineEdit label="Work order title" defaultValue={title} className="text-[16px] font-medium" onSave={saveTitle} />
```

## Props

### InlineEdit

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Names the field for assistive tech: the button reads "Machine name: VMC-05", the input is labeled "Project". |
| `value` | `string` |  | The saved text, when controlled. Changes only after a save succeeds. |
| `defaultValue` | `string` | `""` | The starting text, when uncontrolled. |
| `onValueChange` | `(value: string) => void` |  | Called with the new text once it has saved. |
| `onSave` | `(next: string) => void \| string \| Promise<void \| string>` |  | Persist the change. Return or resolve a message, or throw, to reopen the field with it. |
| `validate` | `(next: string) => string \| undefined` |  | Checked before saving. A message keeps the field open with the error under it. |
| `placeholder` | `string` | `"Empty"` | Shown in the faint color when there is no value. |
| `trim` | `boolean` | `true` | Trims whitespace before validating and saving. |
| `maxLength` | `number` |  | Hard limit on the input. |
| `disabled` | `boolean` | `false` | Shows the text without the edit affordance. |
| `className` | `string` |  | Classes for the root. Set the type here (size, weight, family) and the display and the input inherit it identically. |

## Behavior

- Display and input share one box (padding, border width, line box, inherited font), so the text doesn't move by a pixel when it turns into a field. The whole text is selected on entry.
- Enter saves and Escape cancels, both returning focus to the text; blur saves too, but never pulls focus back. Escape is stopped at the field, so a dialog around it stays open.
- Saving is optimistic: the new text shows at once. A spinner appears only if the save takes longer than 150ms and then stays for at least 300ms; a failure reopens the field with your draft and the message.
- An unchanged value just closes, with no save and no tick. A failed check keeps the field open with the error under it.

## Motion

- The tick pops in on the pop spring and draws its stroke in 320ms on the expo ease-out, right after the text where the eye already is; it fades after 1.6s.
- The error drops 4px into a row that opens over 200ms, so the rows below ease down instead of jumping.
- The pencil slides 2px in on hover or keyboard focus. Reduced motion keeps short fades and drops the pop, the stroke draw and the slide.

## Accessibility

- At rest it's a button named with the label and value, described as "Press Enter to edit"; F2 also opens it.
- While editing, the input carries aria-invalid and aria-describedby pointing at the error.
- A polite live region announces "Project saved" or the error message, since the change happens out of view of a screen reader's cursor.
- On touch screens the text is set at 16px or more in both states, so iOS doesn't zoom when the field opens, and the pencil stays faintly visible.
