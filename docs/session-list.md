# Session List

Signed-in devices that fold away on sign-out, one or all at once.

```bash
npx shadcn@latest add weareparagon/baseford-ui/session-list
```

Source: [components/ui/session-list.tsx](../components/ui/session-list.tsx)

## Usage

```tsx
import { SessionList } from "@/components/ui/session-list";

<SessionList
  sessions={sessions}
  onSessionsChange={setSessions}
  loading={isLoading}
  onRevoke={(session) => api.revokeSession(session.id)}
  onRevokeOthers={() => api.revokeOtherSessions()}
/>
```

## Props

### SessionList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sessions` | `Session[]` |  | Each with device, browser and os (or name), location, ip, lastActiveAt, and current or flag when they apply. |
| `defaultSessions` | `Session[]` | `[]` | Starting list when uncontrolled. |
| `onSessionsChange` | `(sessions: Session[]) => void` |  | Called with the list after a sign-out resolves. |
| `onRevoke` | `(session) => void \| Promise` |  | Signs one session out. Shows Sign out on every row but the current one; the row folds away when it resolves, or shows the error. |
| `onRevokeOthers` | `(sessions) => void \| Promise` |  | Signs out every other session after an inline confirm. Falls back to onRevoke for each. |
| `loading` | `boolean` | `false` | Three skeleton rows shaped like real ones; the header keeps its action, disabled. |
| `heading` | `ReactNode` | `"Active sessions"` | The section title. |
| `description` | `ReactNode` |  | One line under the title. |
| `activeWithin` | `number` | `5` | Minutes within which a session reads “Active now” with a live dot. |

## Behavior

- The current session is always first and never has a Sign out; the rest sort by last activity.
- Sign out spins only after 150ms, over its own label so the button never changes width. A failure keeps the row and says so under it, linked to the button.
- Sign out other sessions asks inline (“Sign out 4 other sessions?”) with focus on the verb; Escape or Cancel puts focus back on the button. Once done, a quiet line says you're only signed in here.
- Relative times render on the client only and tick every 30 seconds while the tab is visible, with the exact time on hover. Location and address stay on one line and trim before they'd wrap.

## Motion

- A signed-out row fades and slides 8px right in 180ms, then its height folds shut in 260ms on the in-out curve so the rows below close the gap.
- Signing out everywhere cascades the same exit down the list, 45ms apart and capped at eight rows, so you watch each device go. The header action swaps with a 4px rise and 2px blur.
- Active sessions carry a softly pinging dot. Reduced motion drops the ping, the slide and the fold for a 120ms fade.

## Accessibility

- A labeled section with a list of sessions. Each Sign out is named for its device and place: “Sign out Firefox on Ubuntu, Frankfurt, Germany”.
- After a sign-out, focus moves to the next row's button (or the heading when none are left), so the keyboard never drops to the page.
- Sign-outs and failures are announced in a polite live region; the loading list is marked busy.
