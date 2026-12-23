# Session Timeout

An idle sign-out warning whose countdown rolls down and drains to zero.

```bash
npx shadcn@latest add weareparagon/baseford-ui/session-timeout
```

Source: [components/ui/session-timeout.tsx](../components/ui/session-timeout.tsx)

## Usage

```tsx
import { SessionTimeout, useIdleWarning } from "@/components/ui/session-timeout";

const { warning, reset } = useIdleWarning({ idleAfter: 14 * 60_000 });

<SessionTimeout
  open={warning}
  onOpenChange={(open) => !open && reset()}
  duration={60}
  onStaySignedIn={() => fetch("/api/session/refresh", { method: "POST" })}
  onSignOut={signOut}
  onExpire={signOut}
  onSignIn={() => router.push("/sign-in")}
/>
```

## Props

### SessionTimeout

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` |  | Whether the warning is showing, controlled. Usually the `warning` from useIdleWarning. |
| `defaultOpen` | `boolean` | `false` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the dialog closes after a choice. |
| `duration` | `number` | `60` | Seconds of warning, counted from when the dialog opens. |
| `expiresAt` | `number \| Date` |  | When the session actually ends, from your server. Takes precedence over duration. |
| `onStaySignedIn` | `() => void \| Promise<unknown>` |  | Refresh the session. A promise shows “Refreshing…”; a rejection keeps the dialog open with the reason. |
| `onSignOut` | `() => void \| Promise<unknown>` |  | Sign out now. A promise shows “Signing out…”. |
| `onExpire` | `() => void` |  | Called once when the countdown reaches zero. Sign the person out here. |
| `onSignIn` | `() => void` |  | Runs from the Sign in again button shown after expiry. |
| `title / description` | `ReactNode` |  | The warning's heading and one line on why it happens. |
| `container` | `HTMLElement \| null` |  | Render inside this positioned element instead of document.body. |

### useIdleWarning

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `idleAfter` (required) | `number` |  | Milliseconds without pointer, key, wheel, touch or scroll input before warning. Returns { warning, reset }. |
| `disabled` | `boolean` | `false` | Stop watching, e.g. while signed out. |

## Behavior

- The countdown is measured against the clock, not counted by a timer, so a throttled background tab still shows the right time the moment it is looked at.
- When time runs out the dialog doesn't vanish: the countdown folds away and it becomes a signed-out notice with Sign in again, telling the person their page is still there.
- Both actions accept promises. While one runs the other is locked, the busy button keeps its width, and a failed refresh shows why above the buttons without closing.
- Once the warning is up, activity no longer resets useIdleWarning: staying signed in is an explicit choice. Escape counts as that choice.

## Motion

- Digits roll downward with NumberFlow, one column at a time; a 2px bar along the top edge drains linearly, second by second, and both turn amber for the last ten seconds.
- The dialog rises 6px and scales from 0.97 in 260ms on the expo ease-out and leaves in 160ms. On expiry the heading swaps with a 6px, 2px-blur crossfade and the countdown folds over 300ms.
- Reduced motion keeps the numbers and the fades, and drops the rise, the scale, the blur and the bar's easing: the bar steps each second instead.

## Accessibility

- An alert dialog: focus starts on Stay signed in, the safe choice, and Tab stays inside. On expiry focus moves to Sign in again.
- The time is announced at 60, 30 and 10 seconds and at sign-out, not every second; the exact time left is always readable in the dialog.
- Color is never the only signal of urgency: the digits and the bar both carry it, and the wording says what happens.
