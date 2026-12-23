# Deploy Status

Deployment row with a live, rolling duration and status changes that settle in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/deploy-status
```

Source: [components/ui/deploy-status.tsx](../components/ui/deploy-status.tsx)

## Usage

```tsx
import { DeployStatus } from "@/components/ui/deploy-status";

<DeployStatus
  status={deploy.status}
  environment="Hall 2"
  commit={{ message: deploy.message, sha: deploy.sha, branch: "main", author: "A. Mehta" }}
  createdAt={deploy.createdAt}
  startedAt={deploy.startedAt}
  finishedAt={deploy.finishedAt}
  error={deploy.error}
  logsHref={`/deployments/${deploy.id}/logs`}
/>
```

## Props

### DeployStatus

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"queued" \| "building" \| "ready" \| "error" \| "canceled"` |  | Where the deployment is. Changing it animates the dot, the label and the error line. |
| `commit` (required) | `{ message: string; sha: string; branch?: string; author?: string }` |  | What was deployed. The sha is shown at 7 characters. |
| `environment` | `string` |  | A tag beside the message, such as Production or Preview. |
| `createdAt` | `number \| string \| Date` |  | When it was created. Drives the relative time and the queued timer. |
| `startedAt` | `number \| string \| Date` |  | When the build started. The duration counts from here while building. |
| `finishedAt` | `number \| string \| Date` |  | When it settled. Freezes the duration. |
| `error` | `string` |  | What went wrong, shown in full under the row when status is error. |
| `logsHref` | `string` |  | Link to the build logs. |
| `onViewLogs` | `() => void` |  | Handle the logs button yourself, for a drawer. Ignored when logsHref is set. |

### DeployStatusDot

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `DeployState` |  | The mark on its own: a ring while queued, a pulse while building, a solid dot once settled. |

### useNow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `live` | `boolean` | `true` | One shared one-second clock for the whole page, paused while the tab is hidden. Returns null during server render. |

## Behavior

- Queued counts from createdAt, building from startedAt, and settled rows show the frozen total, so the number always means the phase you are looking at.
- Every row on the page shares one timer that stops while the tab is hidden and resyncs on return; the pulse and the scanner pause when the row scrolls off screen.
- The status label sits in a cell sized to its longest value, so nothing beside it moves as the deploy moves on.
- On narrow rows the commit message wraps to two lines instead of truncating, the environment tag drops to the meta line, the author hides and Logs becomes an icon button.
- Times render after hydration, so server and client HTML match; the relative time carries the absolute date in its tooltip.

## Motion

- Status changes swap the dot on the pop spring from scale 0.4, and the label slides 6px with a 2px blur in 220ms on the expo ease-out.
- Settling into ready or error sends out one ring (scale 1 to 3, 700ms) so a change seen from the corner of the eye registers; building keeps a soft ping and a 1px scanner on the bottom edge.
- Seconds roll with NumberFlow while live; the error line grows open in 220ms and closes in 160ms.
- Reduced motion keeps 150ms crossfades and drops the ping, ring, scanner, travel and digit roll.

## Accessibility

- Each row has a polite status region that announces Queued, Building, Ready in 41s or Build failed as the deploy moves on.
- The logs control is a real link (or button) named View logs for its sha, with a 44px touch target around the 28px drawing.
- Status is never color alone: the label is always visible text beside the dot.
