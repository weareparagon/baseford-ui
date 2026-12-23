# Inline Validation

Async checks that spin, then draw a tick or strike a cross, without flicker.

```bash
npx shadcn@latest add weareparagon/baseford-ui/inline-validation
```

Source: [components/ui/inline-validation.tsx](../components/ui/inline-validation.tsx)

## Usage

```tsx
import { InlineValidation } from "@/components/ui/inline-validation";

<InlineValidation
  label="Rack position"
  name="rack"
  required
  start="Hall 2 /"
  description="Row letter A–H and a two-digit position."
  validMessage={(v) => `Hall 2 / ${v} is free`}
  validate={async (value, { signal }) => {
    const res = await fetch(`/api/racks/${value}`, { signal });
    return res.ok ? null : `${value} is already registered`;
  }}
/>
```

## Props

### InlineValidation

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | The field’s visible label. |
| `validate` (required) | `(value, { signal }) => Promise<ReactNode \| null> \| ReactNode \| null` |  | Return nothing when valid, or the message to show. Throw when the check itself failed. Honor signal to cancel stale requests. |
| `trigger` | `"change" \| "blur"` | `"change"` | Check once typing pauses, or only when focus leaves. Enter always checks now. |
| `debounce` | `number` | `450` | Milliseconds of quiet typing before a check starts. |
| `minPending` | `number` | `500` | The spinner stays at least this long, so a fast answer never flickers. |
| `description` | `ReactNode` |  | The resting hint. Messages take its place in the same slot. |
| `checkingMessage` | `ReactNode` | `"Checking…"` | Shown under the field while a check runs. |
| `validMessage` | `ReactNode \| (value) => ReactNode` |  | Shown when the value passes. Without it, the tick alone answers. |
| `errorMessage` | `ReactNode` | `"Couldn’t check right now."` | Shown when the check fails, followed by a Try again button. |
| `onStatusChange` | `(status: "idle" \| "checking" \| "valid" \| "invalid" \| "error") => void` |  | Follow the verdict, e.g. to disable submit until valid. |
| `value / defaultValue / onValueChange` | `string` |  | Controlled or uncontrolled value. |
| `required / optional / start / size` | `—` |  | Passed to the underlying Field, label and control. |

### useInlineValidation

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `validate` (required) | `AsyncValidator` |  | Same lifecycle without the UI. Returns { status, message, subject, stale, change, flush, retry, cancel }. |
| `debounce` | `number` | `450` | Delay used by change(). |
| `minPending` | `number` | `500` | Minimum time in the checking state. |

### StatusGlyph

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `ValidationStatus` |  | The 16px end-slot glyph on its own: spinner, tick, cross or warning. |
| `stale` | `boolean` | `false` | Dims the glyph when the answer is about an older value. |

## Behavior

- Each check aborts the one before it and late answers are dropped, so the verdict always matches the latest value.
- Typing dims the previous verdict instead of removing it, then asks again once you pause; typing back to a checked value restores its answer without a request.
- A failed check (network, timeout) says so with Try again, and is never retried behind your back on blur.
- The hint, Checking…, the verdict and the failure share one slot, so messages change without moving the form below.

## Motion

- Glyphs swap on the pop spring from 0.5 scale with a 2px blur; the tick draws in 280ms and the cross strikes in two strokes 90ms apart.
- Messages cross-fade in the same cell with a 4px rise (220ms in, 120ms out); the slot opens and closes its height in 240ms on the expo ease-out.
- Reduced motion keeps the fades and a still spinner, and drops scale, blur, travel and path drawing.

## Accessibility

- The control is aria-busy while checking and aria-invalid on a current failure; every message is linked with aria-describedby.
- Verdicts, not keystrokes, are announced through a polite live region.
- Try again is a real button, and pressing it returns focus to the field.
