# Input

Text field with prefix and suffix slots, a clear that fades in, and Field-aware invalid state.

```bash
npx shadcn@latest add weareparagon/baseford-ui/input
```

Source: [components/ui/input.tsx](../components/ui/input.tsx)

## Usage

```tsx
import { Field } from "@base-ui/react/field";


<Field.Root>
  <Field.Label>Position</Field.Label>
  <Input prefix="Hall 2 / Row F /" defaultValue="F12" />
</Field.Root>

<Input prefix={<Search />} suffix={<InputKbd>⌘K</InputKbd>} placeholder="Search" clearable />
```

## Props

### Input

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | The text, when controlled. Pair with onValueChange. |
| `defaultValue` | `string` | `""` | The starting text, when uncontrolled. |
| `onValueChange` | `(value: string) => void` |  | Called on every edit and when the clear button empties the field. |
| `prefix` | `ReactNode` |  | Leading icon, unit or fixed text. Strings are set quietly and sit close to the value. |
| `suffix` | `ReactNode` |  | Trailing unit, status icon or InputKbd hint. |
| `clearable` | `boolean` | `false` | Shows a clear button while there is a value and the field is hovered or focused. |
| `onClear` | `() => void` |  | Called after the clear button empties the field. |
| `invalid` | `boolean` |  | Marks the field invalid. Inside a Base UI Field this is picked up from its validation automatically. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall, matching buttons of the same size. |
| `className` | `string` |  | Classes for the outer box that carries the border and focus halo. |
| `inputClassName` | `string` |  | Classes for the inner input element. |
| `...props` | `ComponentProps<"input">` |  | Everything else (name, type, placeholder, autoComplete, disabled, readOnly, ref) goes to the input. |

### InputKbd

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | The shortcut, e.g. ⌘K. A 20px keycap sized for the suffix slot. |

## Behavior

- Clear space is reserved from the start, so the button fading in never reflows the text under the caret.
- Clearing empties the field, fires onValueChange with an empty string and puts focus back in the input so typing continues.
- The clear button stays hidden at rest and appears only while the field is hovered or focused, so a settings form full of values doesn't read as a column of crosses.
- Pressing the padding, prefix or suffix focuses the input, as if the whole box were the native control. Browser autofill keeps the Baseford surface instead of painting its own.
- Disabled dims to 50% and drops the shadow; read-only flattens to the frame surface and keeps the text selectable.

## Motion

- Border and halo change over 150ms on focus, hover and invalid; the halo is a 3px ring at 8% foreground (15% danger when invalid), never a colored glow.
- The clear button arrives in 200ms on the expo ease-out from scale 0.75 with a 2px blur, and leaves in 100ms. Press scales it to 0.88.
- Reduced motion keeps the opacity change and drops the scale and blur.

## Accessibility

- Built on the Base UI Input, so a Field.Label names it and Field.Error is linked with aria-describedby automatically.
- invalid sets aria-invalid on the input; the red border is never the only signal when paired with a Field.Error message.
- The clear button is labeled Clear and kept out of the Tab order (select-all and delete does the same from the keyboard); it is inert while hidden.
- Text is 16px on touch screens so iOS doesn't zoom, 13px from the sm breakpoint up.
