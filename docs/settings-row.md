# Settings Row

Label, description and control per row, each showing its own save as it happens.

```bash
npx shadcn@latest add weareparagon/baseford-ui/settings-row
```

Source: [components/ui/settings-row.tsx](../components/ui/settings-row.tsx)

## Usage

```tsx
import { SettingsGroup, SettingsRow, SettingsSwitch } from "@/components/ui/settings-row";

<SettingsGroup title="Hall 2 alerts">
  <SettingsRow label="Inlet temperature warnings" description="Any rack inlet above 27 °C for 2 min.">
    {/* Return the request: the row shows Saving, then Saved, or the error with Try again. */}
    <SettingsSwitch defaultChecked onCheckedChange={(on) => api.patch({ inletWarnings: on })} />
  </SettingsRow>
</SettingsGroup>
```

## Props

### SettingsGroup

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` |  | Heading above the card. Labels the section. |
| `description` | `ReactNode` |  | One line under the heading. |
| `footer` | `ReactNode` |  | A quiet note under the card. |
| `tone` | `"default" \| "danger"` | `"default"` | Danger tints the edge and heading for irreversible settings. |
| `headingLevel` | `2 \| 3 \| 4` | `2` | The title's heading level, to fit the page outline. |

### SettingsRow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | What the setting is. Rendered as a real label pointing at the control. |
| `description` | `ReactNode` |  | What it does. Linked to the control with aria-describedby. |
| `badge` | `ReactNode` |  | A small tag after the label, like Beta or Pro. |
| `status` | `"idle" \| "saving" \| "saved" \| "error"` |  | Drive the indicator yourself. Leave it out to follow the control's reported saves. |
| `errorText` | `ReactNode` | `"Couldn’t save this change."` | Shown under the row when a save fails. |
| `onRetry` | `() => void` |  | Try again, when you control status. Otherwise the row retries the control's last save. |
| `disabled` | `boolean` | `false` | Dims the text and disables the built-in controls. |
| `savedFor` | `number` | `1800` | Milliseconds the Saved tick stays before fading. |

### SettingsSwitch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` |  | Controlled state. |
| `defaultChecked` | `boolean` | `false` | Uncontrolled initial state. |
| `onCheckedChange` | `(checked: boolean) => void \| PromiseLike<unknown>` |  | Return a promise to flip at once, report the save to the row, and flip back if it rejects. |
| `disabled` | `boolean` |  | Also disabled when the row is. |

### SettingsSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `{ value: string; label: ReactNode; disabled?: boolean }[]` |  | The choices. |
| `value` | `string` |  | Controlled value. |
| `defaultValue` | `string` |  | Uncontrolled initial value. Defaults to the first option. |
| `onValueChange` | `(value: string) => void \| PromiseLike<unknown>` |  | Return a promise to show the save; the choice reverts if it rejects. |
| `container` | `HTMLElement \| ref` |  | Portal target for the list. |

### useSettingsRow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `track` | `(promise: PromiseLike<unknown>, retry?: () => void) => void` |  | Report a save from any control. Returns null outside a row. |
| `controlId` | `string` |  | Give it to a switch, checkbox or input so the label targets it. |
| `labelId` | `string` |  | For aria-labelledby on selects and menus, which shouldn't open from a label click. |
| `descriptionId` | `string` |  | For aria-describedby. |

### useSaveStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `savedFor` | `number` | `1800` | The row's save lifecycle on its own. Returns { status, track, retry, reset }. |

## Behavior

- The spinner waits 150ms before showing and stays at least 300ms once it does, so a fast save only ever shows the tick.
- Saves are optimistic: the control moves on the same frame and moves back if the promise rejects, with the reason and Try again under the row.
- A newer save always wins. Toggling twice quickly never lets the first response overwrite the second.
- The status sits on the label line and the error spans under the whole row, so the control never moves under the pointer. Wide controls drop below the text on narrow screens.

## Motion

- The status arrives from 4px left with a 2px blur that clears, 200ms on the expo ease-out; its word swaps inside a fixed-width cell.
- Saving to Saved pops the icon on the pop spring and draws the tick in 300ms. The error line opens its height in 220ms and closes in 140ms.
- The switch thumb stretches 4px while pressed and slides on the snappy spring. Reduced motion keeps short fades and drops travel, blur, stretch and the draw.

## Accessibility

- Each row's label is a real label for its control and the description is linked with aria-describedby; clicking the text toggles a switch.
- Saving and Saved are announced through a polite live region; a failure is announced as an alert with Try again as a real button.
- The row carries aria-busy while a save is in flight. The switch and select are Base UI primitives with their full keyboard models.
