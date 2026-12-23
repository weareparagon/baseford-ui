# Error State

Says what failed and what to do, retries in place, counts every attempt.

```bash
npx shadcn@latest add weareparagon/baseford-ui/error-state
```

Source: [components/ui/error-state.tsx](../components/ui/error-state.tsx)

## Usage

```tsx
import { ErrorState } from "@/components/ui/error-state";

<ErrorState
  heading="Could not load the pass schedule"
  description="The scheduler did not answer within 30 seconds. Try again in a moment."
  onRetry={refetch}
  code="ERR_UPSTREAM_TIMEOUT"
  status={504}
  requestId={error.requestId}
  details={error.message}
/>

// One quiet row inside a card.
<ErrorState variant="inline" heading="Could not load 3 notes." onRetry={refetchNotes} />
```

## Props

### ErrorState

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `heading` (required) | `ReactNode` |  | What happened, in plain words. |
| `description` | `ReactNode` |  | Why, if it helps, and what to do next. |
| `variant` | `"block" \| "inline"` | `"block"` | block fills a region with details; inline is one row inside a card or under a field. |
| `tone` | `"danger" \| "warning"` | `"danger"` | warning for conditions that will pass on their own, like being offline. |
| `onRetry` | `() => unknown` |  | Runs the request again. Return a promise; the button spins while it runs and a rejection counts as another failed attempt. |
| `retryLabel` | `string` | `"Try again"` | The retry button’s label. |
| `code` | `string` |  | Machine code, shown beside Technical details and in the copied report. |
| `status` | `number` |  | HTTP status, if there was one. |
| `requestId` | `string` |  | An id support can look up. |
| `occurredAt` | `number \| Date` |  | When it failed, printed in UTC so server and client render the same text. |
| `details` | `string` |  | The raw message or stack excerpt. Scrolls past 128px. |
| `children` | `ReactNode` |  | More actions beside Try again, such as a status page link. |

## Behavior

- A failed retry is never silent: the mark redraws and “Still failing · attempt 2” grows in under the description, the count rolling on each further failure.
- Try again keeps its width and its focus while it runs (disabled but focusable); the spinner waits 150ms before appearing and then stays at least 450ms.
- Technical details stay collapsed until asked for. The panel lists code, status, request id and UTC time, and one copy button puts the whole report on the clipboard for a support ticket.
- It uses a container query: in a slot narrower than 384px the icon stacks above the text so the details get the full width.

## Motion

- The retry icon winds back 60° over 300ms on hover; its swap to a spinner pops on the pop spring.
- On each failed attempt the mark pops from 0.7 scale and its stroke redraws in 340ms; the attempt line opens its height over 260ms instead of shoving the buttons down.
- The details panel opens its height over 250ms on the in-out quart and closes in 180ms; the chevron turns 90° with it.
- Reduced motion keeps short fades and resolves scale, height and drawing at once.

## Accessibility

- The heading and description sit in role="alert", announced once when the error appears.
- Retry progress goes to a separate polite live region (“Trying again…”, “Still failing after 2 attempts”), so the alert isn’t repeated.
- Technical details is a Base UI Collapsible: a real button with aria-expanded; Enter and Space toggle it.
- The inline retry button grows to a 44px hit area on touch.
