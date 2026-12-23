# System Use Notice

Notice-and-consent gate that unlocks only after the text is read to the end.

```bash
npx shadcn@latest add weareparagon/baseford-ui/system-use-notice
```

Source: [components/ui/system-use-notice.tsx](../components/ui/system-use-notice.tsx)

## Usage

```tsx
import { SystemUseNotice, useNoticeConsent } from "@/components/ui/system-use-notice";

const consent = useNoticeConsent({ storageKey: "use-notice", version: "2026-11", maxAgeHours: 12 });

<SystemUseNotice
  open={consent.required}
  version="2026-11"
  onAcknowledge={async (record) => {
    await fetch("/api/consent", { method: "POST", body: JSON.stringify(record) });
    consent.acknowledge(new Date(record.acknowledgedAt));
  }}
  onDecline={() => signOut()}
>
  <p>Your organization's notice text goes here.</p>
</SystemUseNotice>
```

## Props

### SystemUseNotice

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The notice, in the organization's own wording. Paragraphs are spaced for you. |
| `open` | `boolean` |  | Controlled open state. Uncontrolled, it starts open and closes on acknowledgment. |
| `defaultOpen` | `boolean` | `true` | Initial state when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when acknowledging closes it. Escape and outside presses never do. |
| `onAcknowledge` | `(record: { acknowledgedAt: string; version?: string }) => void \| Promise` |  | Receives the timestamped record. A promise holds the gate, busy, until it settles; a rejection keeps the notice up with a message. |
| `onDecline` | `() => void` |  | Shows a decline action. The gate stays up; sign out or navigate away from here. |
| `version` | `string` |  | Stored with the record. Changing it resets the read-to-end latch. |
| `title` | `ReactNode` | `"Before you continue"` | Dialog title. |
| `description` | `ReactNode` |  | One line under the title, e.g. which system this is. |
| `acknowledgeLabel` | `string` | `"I acknowledge"` | The action. Also pendingLabel, declineLabel, lockedHint, readHint and errorMessage for the rest of the wording. |
| `container` | `HTMLElement \| null` |  | Render inside this element instead of document.body. |

### SystemUseNoticeInline

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The notice text. |
| `acknowledgment` | `NoticeAcknowledgment \| null` |  | Controlled record. With one, the block folds to a single signed line. |
| `defaultAcknowledgment` | `NoticeAcknowledgment \| null` | `null` | Initial record when uncontrolled. |
| `onAcknowledgmentChange` | `(record: NoticeAcknowledgment \| null) => void` |  | Called with the new record. |
| `onAcknowledge` | `(record) => void \| Promise` |  | Same as the gate: store the record, reject to refuse it. |
| `acknowledgedLabel` | `(time: string) => string` |  | Builds the line shown afterwards from the Zulu time. |
| `title` | `ReactNode` | `"System use notice"` | Heading of the block. |

### useNoticeConsent

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `storageKey` (required) | `string` |  | One key per notice. Returns { ready, required, record, acknowledge, reset }. |
| `version` | `string` |  | A stored record for another version does not count. |
| `maxAgeHours` | `number` |  | Ask again this long after the last acknowledgment. The hook wakes itself at that moment. |
| `storage` | `{ getItem, setItem, removeItem }` | `sessionStorage` | Any synchronous store: localStorage, a cookie wrapper, an in-memory cache of a server record. |

## Behavior

- The action unlocks when a sentinel after the last line has been fully inside the scroll region, so wheel, touch, keyboard and assistive scrolling all count, and a text that fits unlocks at once.
- Pressing the locked action pages the text down instead of doing nothing, so it is never a dead button.
- Escape and outside presses are cancelled: the only ways out are acknowledge and, if offered, decline.
- If onAcknowledge rejects, nothing is treated as acknowledged: the notice stays with the reason under it.
- useNoticeConsent reports ready false until storage has been read on the client, so the gate never flashes for someone who already agreed.

## Motion

- A hairline under the text fills with scroll progress, driven by a motion value, and stays full once the end is reached.
- The hint's arrow becomes a tick that draws in 260ms on the expo ease-out; the inline block folds to one line over 200ms.
- The dialog scales from 0.97 over 260ms and leaves in 160ms. Reduced motion drops the draw, the fold and the scale.

## Accessibility

- A Base UI alert dialog: focus is trapped, the page behind is inert, and focus starts on the text region so arrow keys, Space and Page Down read it.
- The locked action uses aria-disabled, stays in the tab order and is described by the hint, so the reason it is locked is heard.
- The hint is a status region: reaching the end and a failed recording are announced.
