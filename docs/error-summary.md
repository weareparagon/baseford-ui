# Error Summary

Lists every problem on submit, links to each field, and thins out as you fix.

```bash
npx shadcn@latest add weareparagon/baseford-ui/error-summary
```

Source: [components/ui/error-summary.tsx](../components/ui/error-summary.tsx)

## Usage

```tsx
import { ErrorSummary } from "@/components/ui/error-summary";

const [submits, setSubmits] = useState(0);

<form noValidate onSubmit={(e) => { e.preventDefault(); setSubmits((n) => n + 1); }}>
  <ErrorSummary
    submitCount={submits}
    gap={16}
    errors={[
      { id: "permit", label: "Permit to work number", message: "Use the number on the issued permit" },
      { id: "email", label: "Site contact email", message: "Enter a full address" },
    ]}
  />
  {/* fields with id="permit" and id="email" */}
</form>
```

## Props

### ErrorSummary

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `errors` (required) | `{ id: string; label: ReactNode; message: ReactNode }[]` |  | Current problems in field order. id is the control’s id (or name). An empty list closes the summary. |
| `submitCount` | `number` | `0` | Increment on each submit. Every new count with errors moves focus to the summary. |
| `title` | `(count: number) => ReactNode` | `“Fix 3 problems to continue”` | Heading; the default rolls the count as it changes. |
| `resolvedTitle` | `ReactNode \| null` | `"Everything’s fixed"` | Shown for 1.8s after the last fix before the summary closes. null closes at once. |
| `gap` | `number` | `0` | Space below the summary while open, animated with its height so the form never jumps. |
| `onSelect` | `(item) => void` |  | Called after a link has moved focus to its field. |
| `className` | `string` |  | Classes for the wrapper inside the height animation. |

### focusField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Scrolls the field’s label to the center, focuses the control and selects its text. Returns the element, or null. |
| `smooth` | `boolean` | `true` | Smooth scroll; pass false under reduced motion. |

## Behavior

- Takes focus on each submit that has errors, so the list is read first and Tab starts at the first link.
- Links scroll the field’s label into view (not just the input) and select the value, so the fix starts with typing.
- As errors are fixed, their rows leave and the count rolls down; the last fix turns the card green with “Everything’s fixed”, then it closes.
- Messages wrap rather than truncate: an error is something you have to read in full.

## Motion

- Opens from zero height in 320ms on the expo ease-out while the card settles 6px down on the soft spring; closes in 220ms.
- Rows stagger 25ms apart only when the list first opens; later removals collapse their row in 200ms while the rest glide up by layout.
- The count rolls with NumberFlow and the icon pops between alert and check. Reduced motion keeps fades and an instant count.

## Accessibility

- A labeled region with a real heading, focused programmatically on submit, with a visible halo.
- Each problem is a real link to #id, so it works with keyboard, middle-click and screen reader link lists.
- Errors are named by field label and say how to fix them, never by color alone.
