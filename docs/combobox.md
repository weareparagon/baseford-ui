# Combobox

Filters as you type, sets the matched run in bold and creates what’s missing.

```bash
npx shadcn@latest add weareparagon/baseford-ui/combobox
```

Source: [components/ui/combobox.tsx](../components/ui/combobox.tsx)

## Usage

```tsx
import { Combobox } from "@/components/ui/combobox";

<Combobox
  label="Work package"
  options={packages}
  placeholder="Find or create a work package"
  noun="work packages"
  onCreate={async (name) => {
    const pkg = await api.workPackages.create({ name });
    return { value: pkg.id, label: pkg.name };
  }}
/>
```

## Props

### Combobox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `{ value: string; label: string; icon?; hint?; disabled? }[]` |  | What can be chosen. Hints sit right-aligned in mono: counts, codes, shortcuts. |
| `value` | `string \| null` |  | The chosen value, when controlled. Its label is written into the input. |
| `defaultValue` | `string \| null` | `null` | The initial value, when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` |  | Called on choose, create and clear. |
| `onCreate` | `(query: string) => Option \| Promise<Option>` |  | Turns on the Create row when nothing matches exactly. Return the new option; throw to show a failure with a retry. |
| `createLabel` | `(query: string) => ReactNode` | `Create “query”` | Wording for the create row, e.g. Create project “query”. |
| `label` | `ReactNode` |  | Visible label, tied to the input. Without one, pass aria-label. |
| `placeholder` | `string` | `"Search…"` | Shown in the empty input. |
| `noun` | `string` | `"results"` | Used in the empty state: No projects match “query”. |
| `disabled` | `boolean` | `false` | Dims the field and ignores input. |
| `invalid` | `boolean` | `false` | Danger border and aria-invalid. |
| `name` | `string` |  | Submits the value with a surrounding form. |
| `container` | `HTMLElement \| RefObject` |  | Where to portal the popup. Defaults to document.body. |

### Highlight

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` (required) | `string` |  | A label to render. Exported so custom rows can match the same way. |
| `query` (required) | `string` |  | The run to set in the primary color, matched ignoring case and accents. |

## Behavior

- Matching ignores case and accents in both the filter and the highlight, and maps back to the original characters, so “portugues” lights up “Português” exactly.
- The create row appears only when no option matches the query exactly, after any partial matches, and Enter reaches it like any other row.
- An async create keeps the list open with a spinner in the row and in the field; failure turns the row into “Couldn’t create … Try again” for a second Enter, and repeats the message under the field once the list closes.
- Leaving with a half-typed query puts the chosen label back instead of keeping stray text. Long labels truncate; their match stays visible from the start.

## Motion

- The popup grows from the field: scale 0.96 and opacity in 160ms on the expo ease-out, out in 100ms.
- The highlight glides after the pointer on the follow spring and jumps when typing or pressing arrows, because the list is re-filtering under it.
- Clear and the busy spinner swap in the same 24px slot on the pop spring, scaling from 0.6 with a 2px blur. Reduced motion keeps 120ms fades only.

## Accessibility

- Base UI's combobox: the input has role combobox with aria-expanded and aria-activedescendant into a listbox; the label is a real label for the input.
- Arrows move, Enter chooses or creates, Escape closes; the first match is highlighted as you type so Enter picks it.
- A polite status region announces “Creating …” and failures; the field gets aria-invalid and aria-describedby to the message.
