# Restricted State

Access-denied states that name the resource, the grantor and one next step.

```bash
npx shadcn@latest add weareparagon/baseford-ui/restricted-state
```

Source: [components/ui/restricted-state.tsx](../components/ui/restricted-state.tsx)

## Usage

```tsx
import { RestrictedState, RestrictedOverlay } from "@/components/ui/restricted-state";

<RestrictedState
  variant="need-to-know"
  resource="Technical drawing, 3 sheets"
  grantor="Document control, Hangar 2"
  reference="TD-4471-C/ACC-0932"
  request={status}
  onRequestChange={setStatus}
  onRequestAccess={(justification) => api.requestAccess(docId, justification)}
/>

// Over a region: the children mount only when access is allowed.
<RestrictedOverlay restricted={!canRead} variant="unauthorized" requirement="Role: Engineering reviewer">
  <Drawing id={docId} />
</RestrictedOverlay>
```

## Props

### RestrictedState

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"unauthorized" \| "need-to-know" \| "locked" \| "export-controlled"` | `"unauthorized"` | Why it is withheld. Sets the glyph, the default wording and the built-in action. |
| `resource` | `ReactNode` |  | What the thing is, without its content: a type, a count, an ID the person may already know. |
| `requirement` | `ReactNode` |  | The role, group or condition that opens it. |
| `grantor` | `ReactNode` |  | Who can grant access. |
| `reference` | `string` |  | The ID to quote when asking. Mono, never truncated, with a copy button. |
| `heading` | `ReactNode` |  | Replaces the variant's heading. description replaces the line under it. |
| `request` | `"idle" \| "pending" \| "submitted" \| "denied"` |  | need-to-know: where the request stands. Controlled; defaultRequest and onRequestChange for the rest. |
| `onRequestAccess` | `(justification: string) => void \| Promise` |  | need-to-know: send the request. A promise shows Sending; a rejection keeps the text and says so. |
| `minJustification` | `number` | `20` | Characters of justification required before sending. |
| `requestedAt` | `Date \| string` |  | When the request went in. Stamped on send if you don't pass it. |
| `deniedReason` | `ReactNode` |  | Shown after “Request denied.” |
| `onUnlock` | `() => void` |  | locked: shows the unlock action and opens your own re-authentication. unlockLabel renames it. |
| `children` | `ReactNode` |  | Other actions, usually one RestrictedAction. |
| `size` | `"sm" \| "md"` | `"md"` | sm inside a panel or overlay; md for a page. |
| `headingLevel` | `2 \| 3 \| 4` | `3` | Heading element, to fit the page outline. |

### RestrictedOverlay

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `restricted` (required) | `boolean` |  | While true the children are not rendered at all. |
| `children` | `ReactNode` |  | The protected content. |
| `action` | `ReactNode` |  | The state's action slot, since children are the content here. |
| `minHeight` | `number \| string` | `220` | Keeps the region's footprint while its content is withheld. |
| `wrapperClassName` | `string` |  | Class for the wrapper. Every RestrictedState prop is also accepted. |

### RestrictedAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary"` | `"primary"` | A button styled for the action row. |

## Behavior

- Nothing about the content is rendered: the overlay swaps the children out of the tree instead of blurring them, because a blur can be removed in dev tools.
- Sending with too little justification does not silently disable: the field is marked, the count of missing characters turns red and focus returns to the field.
- A failed send returns to the form with the text intact. A denied request shows the reason and offers to request again.
- The reference wraps instead of truncating, since it is the thing the person has to quote.
- This is the presentation of a decision made on the server; never send the content to a client that may not read it.

## Motion

- The lock's shackle draws shut in 360ms as the state arrives; a sent request swaps it for a tick that draws in 300ms.
- When access is granted the content fades up 4px over 200ms and the state leaves in 100ms.
- Reduced motion shows the glyphs complete and keeps only the fade.

## Accessibility

- A section labelled by its heading, with the facts in a description list.
- The justification is a labelled textarea described by its hint; an invalid send sets aria-invalid and moves focus to it.
- Sent and denied are status regions, and a failed send is an alert, so each change in the request is announced.
