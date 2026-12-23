# Banner

Region-wide notice that collapses smoothly when dismissed and can remember it.

```bash
npx shadcn@latest add weareparagon/baseford-ui/banner
```

Source: [components/ui/banner.tsx](../components/ui/banner.tsx)

## Usage

```tsx
import { Banner, BannerAction } from "@/components/ui/banner";

<Banner
  tone="danger"
  title="Coolant low on VMC-04."
  dismissible
  action={<BannerAction href="/cell/vmc-04/coolant">Log top-up</BannerAction>}
>
  Concentration is 3.1 %, under the 5 % minimum. Shift 3 jobs on VMC-04 stay held until it is topped up.
</Banner>

// Dismissed once, gone on this device until the key changes.
<Banner variant="inset" tone="info" dismissible storageKey="controller-update-2026-11-28">
  Cell controller update on 28 Nov, 02:00–03:00 UTC.
</Banner>
```

## Props

### Banner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `"neutral" \| "info" \| "success" \| "warning" \| "danger"` | `"neutral"` | Sets the soft surface, the hairline and the icon. Warning and danger are announced as alerts. |
| `variant` | `"bar" \| "inset"` | `"bar"` | A full-bleed strip with a bottom hairline across a region, or a rounded block inside a content column. |
| `title` | `ReactNode` |  | A few words in the primary color, read before the message. |
| `children` | `ReactNode` |  | The message. Wraps; never truncated. |
| `action` | `ReactNode` |  | Usually a BannerAction. Sits at the end of the line, or under the message when the banner is narrower than 480px. |
| `icon` | `ReactNode \| false` |  | Replace the tone's icon, or hide it. |
| `dismissible` | `boolean` | `false` | Adds a close button. |
| `open` | `boolean` |  | Controlled visibility. |
| `defaultOpen` | `boolean` | `true` | Uncontrolled initial visibility. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when it is dismissed. |
| `storageKey` | `string` |  | Remember the dismissal in localStorage under this key, across tabs. Change the key to show a new message. |
| `dismissLabel` | `string` | `"Dismiss"` | Accessible name for the close button. Name the notice when there are several. |

### BannerAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` |  | Renders a link; otherwise a button. |
| `children` | `ReactNode` |  | A verb and a noun: Log top-up, Open work order. |

### useBannerDismissal

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `key` | `string \| undefined` |  | Returns { dismissed, dismiss, restore } for a storageKey, so a settings page can bring a notice back. |

## Behavior

- Dismissing collapses the banner's height, so the page below slides up instead of jumping. Space it with a margin through className rather than a parent gap, so the gap collapses with it.
- Remembered dismissals are read after hydration, so the server and first render agree. For no flash at all, read the choice on the server (a cookie) and pass defaultOpen.
- If focus was inside when it closes, focus moves to the next focusable element on the page instead of falling back to the top of the document.
- Storage that throws (private mode, blocked) still hides the banner for the visit.

## Motion

- Height collapses over 280ms on the in-out quart curve while the content fades in 160ms, so the text is gone before the space closes.
- The action's arrow leans 2px forward on hover over 200ms; the close button presses to 0.9.
- Reduced motion drops the height animation: the banner fades out in 150ms and the space closes at once.

## Accessibility

- Warning and danger banners use role=alert; the others role=status. A visually hidden prefix (Warning:, Error:) means tone never depends on color.
- The close button has a 44px touch target and a name you can make specific, like Dismiss coolant notice.
- Content is in DOM order: icon, message, action, close, so it reads and tabs naturally.
