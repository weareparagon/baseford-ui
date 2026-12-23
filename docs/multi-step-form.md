# Multi-step Form

Steps slide the way you travel, validate one at a time, and keep every answer.

```bash
npx shadcn@latest add weareparagon/baseford-ui/multi-step-form
```

Source: [components/ui/multi-step-form.tsx](../components/ui/multi-step-form.tsx)

## Usage

```tsx
import {
  MultiStepForm, MultiStepFormActions, MultiStepFormContent,
  MultiStepFormProgress, MultiStepFormStep, MultiStepFormSummary, useMultiStepForm,
} from "@/components/ui/multi-step-form";

const steps = [
  { id: "aircraft", label: "Aircraft", title: "Identify the aircraft" },
  { id: "defect", label: "Defect", title: "Describe the defect" },
  { id: "review", label: "Review", title: "Review and raise" },
];

<MultiStepForm steps={steps} labels={{ submit: "Raise work order" }} onComplete={(values) => raiseWorkOrder(values)}>
  <MultiStepFormProgress />
  <MultiStepFormContent>
    <MultiStepFormStep id="aircraft">{/* fields with name="…" */}</MultiStepFormStep>
    <MultiStepFormStep id="defect">{/* … */}</MultiStepFormStep>
    <MultiStepFormStep id="review"><Review /></MultiStepFormStep>
  </MultiStepFormContent>
  <MultiStepFormActions />
</MultiStepForm>
```

## Props

### MultiStepForm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` (required) | `{ id: string; title: string; label?: string; description?: string }[]` |  | The steps in order. label is the short name on the track; title heads the step. |
| `step / defaultStep / onStepChange` | `string` |  | The current step id, controlled or uncontrolled. |
| `onComplete` | `(values) => void \| Promise<void>` |  | Called with every field’s value after all steps pass. Resolve to finish, throw to show the error line. |
| `labels` | `{ back, continue, backToReview, submit, submitting, done, error }` |  | Button and message wording. |
| `…form props` | `React.ComponentProps<"form">` |  | aria-label, className and the rest go on the native form. |

### MultiStepFormProgress

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…nav props` | `React.ComponentProps<"nav">` |  | Step count, the segmented track and labels; visited steps can be pressed to return. |

### MultiStepFormContent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…div props` | `React.ComponentProps<"div">` |  | Wraps the steps and animates its height between them. |

### MultiStepFormStep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Matches an entry in steps. |
| `onContinue` | `(values) => boolean \| void \| Promise<boolean \| void>` |  | Runs after the step’s fields pass, e.g. a server check. Return false to stay; Continue shows a spinner while it resolves. |
| `hideHeader` | `boolean` | `false` | Leave out the built-in title and description. |

### MultiStepFormActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…div props` | `React.ComponentProps<"div">` |  | Back and Continue; Continue becomes Back to review after an edit and the submit label on the last step. |

### MultiStepFormSummary

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `{ step: string; label: string; value: ReactNode }[]` |  | Answers grouped by step, each group with an Edit that returns to review. |
| `emptyValue` | `ReactNode` | `"Not set"` | Shown for empty answers. |

### useMultiStepForm

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `returns` | `{ steps, index, values, status, edit, back, requestStep, … }` |  | values is a snapshot of every field, refreshed on each step change; use it to build the review. |

## Behavior

- Every step stays mounted in one native form, so values, touched state and errors survive going back, and the final submit sees every field.
- Continue (or Enter in a field) validates only the step on screen: each named field shows its error and the first invalid one is focused with its text selected.
- Edit on the review jumps to that step and turns Continue into Back to review, so a correction is one step, not three.
- The final submit re-checks earlier steps and sends you to the first that no longer passes; double presses are ignored while anything is pending.

## Motion

- Steps slide 28px in the direction of travel with a 2px blur that clears: 340ms in on the expo ease-out, 200ms out. Jumping back several steps still comes from the left.
- The height glides between steps over 340ms on ease-in-out, starting from wherever it is if interrupted; at rest it is auto, so errors can grow a step freely.
- Track segments fill in 420ms, completed labels draw a tick, the step number rolls, and the primary button’s width springs to fit its new label.
- Reduced motion keeps a 150ms fade between steps and drops the travel, blur and height animation.

## Accessibility

- Each step is a labeled region; when you move, focus lands on its heading so screen readers announce where you are.
- The track is a nav with aria-current="step"; completed steps say “done”, and steps you haven’t reached are disabled buttons.
- Busy and done states are announced through a polite live region; inactive steps are inert and hidden.
