# Save Bar

Rises when a form is dirty, nudges before you leave, ticks once saved.

```bash
npx shadcn@latest add weareparagon/baseford-ui/save-bar
```

Source: [components/ui/save-bar.tsx](../components/ui/save-bar.tsx)

## Usage

```tsx
import { SaveBar, useUnsavedChangesWarning } from "@/components/ui/save-bar";

const dirty = !isEqual(values, saved);
useUnsavedChangesWarning(dirty);

<SaveBar
  dirty={dirty}
  changes={changedFields.length}
  nudgeKey={leaveAttempts}
  onDiscard={() => setValues(saved)}
  onSave={() => api.sites.update(values).then(() => setSaved(values))}
/>
```

## Props

### SaveBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `dirty` (required) | `boolean` |  | Whether the form differs from what’s saved. The bar shows while true, and through the saved moment after. |
| `onSave` (required) | `() => unknown` |  | Return a promise to get Saving…, then a tick, then the bar leaves. Reject to keep it with Try again. |
| `onDiscard` (required) | `() => void` |  | Reset the form. The bar leaves when dirty turns false. |
| `changes` | `number` |  | How many fields changed; the count rolls beside the message. |
| `nudgeKey` | `number` | `0` | Increment when someone tries to navigate away. The bar pulses and says “Save or discard first”. |
| `position` | `"fixed" \| "absolute"` | `"fixed"` | Pinned to the viewport, or to the nearest positioned container. |
| `shortcut` | `boolean` | `true` | ⌘S / Ctrl+S saves while the bar is up, with the hint on the button. |
| `labels` | `{ unsaved, save, discard, saving, saved, error, nudge }` |  | Your wording for every state. |

### useUnsavedChangesWarning

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `dirty` (required) | `boolean` |  | Adds the browser’s leave-page prompt while true, removes it when false. |

## Behavior

- Stays through the saved moment even though dirty has already turned false, so the tick is seen, then leaves after 1.4s.
- A failed save keeps the bar, turns the message to “Couldn’t save” and the button to Try again; nothing is lost.
- Every message shares one grid cell, so the bar never changes width as it talks; Save keeps its width while the spinner runs.
- On a narrow container the message keeps its row and Discard and Save share the next, full width, for thumbs.

## Motion

- Rises 24px on a spring (420 stiffness, 34 damping) with a 4px blur that clears; leaves 16px down in 200ms.
- The nudge lifts the bar 6px and settles it over 600ms while the border warms to the warning tone for 2.2s.
- Messages slide 6px through the same cell; the dot becomes a drawn tick on save. Reduced motion keeps short fades only.

## Accessibility

- A labeled region; each state change (unsaved, saving, saved, couldn’t save) is announced politely once.
- Save carries aria-busy while working and aria-keyshortcuts for ⌘S / Ctrl+S; the shortcut is ignored once saved.
- Discard and Save are real buttons in reading order after the message; while saved they leave the tab order.
