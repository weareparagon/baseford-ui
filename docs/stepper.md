# Stepper

Wizard steps whose numbers draw into ticks as the rail fills.

```bash
npx shadcn@latest add weareparagon/baseford-ui/stepper
```

Source: [components/ui/stepper.tsx](../components/ui/stepper.tsx)

## Usage

```tsx
import { Stepper, StepperStep } from "@/components/ui/stepper";

<Stepper value={step} onValueChange={setStep}>
  <StepperStep title="Account" />
  <StepperStep title="Workspace" />
  <StepperStep title="Billing" loading={saving} error={error} />
  <StepperStep title="Invite team" optional />
</Stepper>

// Vertical, with each step's content opening under it.
<Stepper value={step} onValueChange={setStep} orientation="vertical">
  <StepperStep title="Connect gateway" description="edge-gw-02.hall2.local">
    <RepoPicker />
  </StepperStep>
  <StepperStep title="Configure build" />
</Stepper>
```

## Props

### Stepper

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | The current step, from 0. Set it to the number of steps to show everything complete. |
| `defaultValue` | `number` | `0` | Starting step when uncontrolled. |
| `onValueChange` | `(value: number) => void` |  | Called when someone picks a step from the rail. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | A row of steps with labels underneath, or a column with content under the current step. |
| `linear` | `boolean` | `true` | Only completed steps can be revisited. Set false to let people jump ahead. |

### StepperStep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | The step's name. |
| `description` | `ReactNode` |  | A quieter second line: the answer given, or what the step asks for. |
| `error` | `ReactNode` |  | Marks the step as failed and shows the message in place of the description. |
| `loading` | `boolean` | `false` | A turning arc around the step while it validates or saves. |
| `optional` | `boolean` | `false` | Adds a quiet Optional label. |
| `disabled` | `boolean` | `false` | The step can't be chosen from the rail. |
| `children` | `ReactNode` |  | Vertical only: content that opens under the step while it's current. |

### useStepper

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` (required) | `number` |  | Number of steps. Returns { value, setValue, next, back, reset, isFirst, isLast, isComplete }. |
| `defaultValue` | `number` | `0` | Starting step. |

## Behavior

- Completed steps are buttons that take you back; the current and upcoming steps are plain text unless linear is off, so a rail never offers a jump the flow can't honor.
- Horizontal steps share the width equally and truncate long titles; below 480px of container width the labels step aside for a single “Workspace · Step 2 of 4” line under the rail.
- An error keeps the rail filled up to the failed step and replaces its description with the message; clearing the error returns it to current.
- In vertical mode the closed panels are inert, so fields in steps you aren't on stay out of the tab order.

## Motion

- On completion the number pops out and a tick draws its path in 300ms on the expo ease-out, while the connector fills toward the next step over 360ms on ease-in-out, 80ms behind.
- Going back empties the connector in 200ms with no delay, so the rail never lags the click. Vertical panels open by grid rows over 260ms so the steps below move rather than jump.
- Steps chosen from the keyboard change on the same frame. Reduced motion keeps 150ms fades and drops the pop, the draw and the fill.

## Accessibility

- An ordered list labeled Progress; the current step has aria-current="step" and every step reads as “Step 2 of 4: Workspace, completed” or “needs attention”.
- Revisitable steps are native buttons in the tab order with a visible focus ring; the rest are not focusable.
- The circle and its glyphs are decorative; status is carried in text, never color alone.
