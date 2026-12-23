# Procedure

A step-by-step procedure signed off in order, with callouts, readings and stamped records.

```bash
npx shadcn@latest add weareparagon/baseford-ui/procedure
```

Source: [components/ui/procedure.tsx](../components/ui/procedure.tsx)

## Usage

```tsx
import { Procedure } from "@/components/ui/procedure";

const steps = [
  { id: "open", title: "Open disconnect DS-4",
    callouts: [{ kind: "warning", text: "Arc flash hazard. Stand to the hinge side." }] },
  { id: "air", title: "Bleed the air line and record the residual pressure",
    input: { type: "reading", label: "Residual pressure", unit: "psi", min: 0, max: 2 } },
  { id: "try", title: "Try to start the press", input: { type: "check" } },
  { id: "block", title: "Insert the die safety block", skippable: true },
];

<Procedure title="Lockout/tagout, Press 4" reference="LOTO-P4-07" steps={steps} initials="RMK" onRecordsChange={save} />
```

## Props

### Procedure

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` (required) | `ProcedureStepDef[]` |  | { id, title, detail, callouts, input, skippable }. input is confirm, reading (unit, min, max) or check (pass / fail / N/A). |
| `initials` (required) | `string` |  | Stamped on every step that is signed or skipped. |
| `title` (required) | `ReactNode` |  | The procedure's name in the sticky header. |
| `reference` | `string` |  | Document or task-card number, in mono. |
| `records` | `Record<string, ProcedureRecord>` |  | Signed steps by id. Controlled. |
| `defaultRecords` | `Record<string, ProcedureRecord>` | `{}` | Steps already signed when the procedure opens. |
| `onRecordsChange` | `(records) => void` |  | Called with every signature or skip. |
| `held` | `boolean` |  | Whether the procedure is on hold. Controlled. |
| `defaultHeld` | `boolean` | `false` | Start on hold. |
| `onHeldChange` | `(held: boolean) => void` |  | Called by Hold and Resume. |
| `timeZone` | `string` | `"UTC"` | Zone for the time stamps. UTC stamps carry a Z. |
| `onFinish` | `(records, exceptions) => void` |  | Called once when the last step is signed. |
| `children` | `ReactNode` |  | Shown under the final summary: a release signature, a print action. |

### ProcedureStep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `step` (required) | `ProcedureStepDef` |  | The step to draw. Its state (locked, current, done, skipped) comes from the procedure. |
| `index` (required) | `number` |  | Zero-based position, for the number and the order check. |

### ProcedureCallout

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `kind` | `"warning" \| "caution" \| "note"` | `"note"` | Risk to people, risk to equipment, or information. Each has its own shape and word. |
| `onAcknowledge` | `() => void` |  | Adds the Acknowledge button. Omit for a callout that is only shown. |
| `acknowledged` | `boolean` | `false` | Shows the drawn tick and locks the button. |
| `label` | `string` |  | Replaces the word. |

### useProcedure

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `{ steps, initials, records?, defaultRecords?, onRecordsChange?, held?, defaultHeld?, onHeldChange? }` |  | Returns { records, currentIndex, current, finished, exceptions, held, complete(id, entry), skip(id, reason), hold(), resume() }. complete and skip return false out of turn or on hold. |

## Behavior

- Strictly sequential: only the first unsigned step can be signed. Later steps show their instruction, muted, so the technician can read ahead.
- Warnings and cautions must each be acknowledged before the step's inputs unlock; notes are shown without a gate.
- A reading outside its range is flagged as it is typed and can still be recorded, with a required note. A fail needs a note; a skip needs a reason and is offered only on skippable steps.
- Signed steps collapse to one line with the result, initials and time; exception notes stay visible under them and are gathered in the final summary.
- Hold disables every input and marks the header; signed records are not editable here. Stopping on a failed step is your rule to apply in onRecordsChange.

## Motion

- Signing draws the tick in 220ms; the step body closes on height in 120ms as the next opens in 180ms on the expo ease-out.
- The progress bar fills with a 200ms scaleX. Acknowledge draws its tick in 200ms.
- Reduced motion swaps steps instantly and drops the draws; records present at load never animate.

## Accessibility

- An ordered list of headed steps; the current one carries aria-current="step" and the header has a progressbar with "3 of 6 steps signed".
- After a signature, focus moves to the next step's instruction, or to the summary at the end.
- Callouts differ by shape and word, not only color. Missing notes are announced with role="alert" and focus goes to the field. Pass/fail/N/A is a native radio group.
