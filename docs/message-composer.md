# Message Composer

Grows with its text, takes files and emoji, and turns its mic into send.

```bash
npx shadcn@latest add weareparagon/baseford-ui/message-composer
```

Source: [components/ui/message-composer.tsx](../components/ui/message-composer.tsx)

## Usage

```tsx
import { MessageComposer } from "@/components/ui/message-composer";

<MessageComposer
  placeholder="Message A. Mehta"
  onSend={({ text, attachments }) => send(conversationId, text, attachments)}
  onVoice={(clip) => sendVoice(conversationId, clip.blob, clip.duration)}
  maxFileSize={25_000_000}
  draftKey={conversationId}
/>
```

## Props

### MessageComposer

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onSend` (required) | `(message: { text: string; attachments: ComposerAttachment[] }) => void` |  | Called with the trimmed text and the attachments. The field clears and keeps focus straight away. |
| `value` | `string` |  | Controlled text. |
| `defaultValue` | `string` | `""` | Starting text when uncontrolled. |
| `onValueChange` | `(text: string) => void` |  | Every edit, including a restored draft and the clear after sending. |
| `attachments` | `ComposerAttachment[]` |  | Controlled attachments. Set progress (0–1) or error on an item to show its upload. |
| `defaultAttachments` | `ComposerAttachment[]` | `[]` | Starting attachments when uncontrolled. |
| `onAttachmentsChange` | `(attachments: ComposerAttachment[]) => void` |  | Files added by picker, paste or drop, or removed. |
| `onVoice` | `(clip: VoiceRecording) => void` |  | Turns on voice notes: the button is a mic while the field is empty. Receives the blob, an object URL, the duration and 48 peaks. |
| `onTypingChange` | `(typing: boolean) => void` |  | True while typing, false 3s after the last keystroke, on send or on blur. For typing indicators. |
| `placeholder` | `string` | `"Message"` | Shown in the empty field. |
| `label` | `string` | `"Message"` | The field's accessible name. |
| `maxLength` | `number` |  | Soft limit. A count appears in the last 10%; past it the box turns red and sending stops. |
| `maxRows` | `number` | `8` | Lines before the field scrolls instead of growing. |
| `accept` | `string` |  | File types the picker offers. |
| `maxFileSize` | `number` |  | Bytes. Larger files are refused with a message that names them. |
| `draftKey` | `string` |  | Keeps the draft in localStorage under this key until it's sent. |
| `emojis` | `{ emoji: string; label: string }[]` | `defaultEmojis` | The picker's emoji, in order, with names for screen readers. |
| `header` | `React.ReactNode` |  | Rendered inside the box above the text: a reply preview, an editing banner. |
| `disabled` | `boolean` | `false` | Dims the box and stops input. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Where the emoji picker and tooltips portal. |

### useVoiceRecorder

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onError` | `(message: string) => void` |  | A plain sentence when the mic is blocked, missing or unsupported. Returns { state, levels, elapsed, start, stop, cancel }; stop resolves with the clip. |

## Behavior

- Enter sends and Shift+Enter breaks the line on a keyboard; on a touch screen Enter is a new line and the button sends. Nothing sends mid-composition in Chinese or Japanese input.
- Files come in by picker, paste or drop onto the box. Oversized files are refused by name in a line under the box; image chips show a thumbnail, others the extension and size, and uploads draw a progress hairline.
- Emoji go in at the caret through the browser's editing pipeline, so undo still works, and the caret returns to the text after a pick.
- Recording keeps the text row mounted underneath, so the draft and caret survive. A blocked or missing mic says what to do; clips under a second are discarded with a reason.
- Past the last row the field scrolls and its top edge fades, so a cut line reads as more above.

## Motion

- The send disc fills from the center on the pop spring the moment there's something to send; the mic and arrow swap inside a fixed 16px box with a 45° turn and a 3px blur.
- The field grows upward in 120ms as lines are added, clipped from the top so the caret line never leaves view.
- Attachment chips pop in from 0.85 and neighbors slide over on the snappy spring; the strip opens in 220ms. The notice line opens its own space in 200ms instead of reserving it.
- Reduced motion swaps every transform, blur and spring for 120ms fades and makes the growth instant.

## Accessibility

- A real form: the arrow is a submit button named Send message, with Enter shown in its tooltip and aria-keyshortcuts.
- Every icon button has a name and a tooltip; remove buttons name their file. The emoji grid is one tab stop with arrow keys, Home and End.
- Refused files, mic errors and the character count are linked to the field with aria-describedby and announced politely.
- While recording, focus moves to send: Enter sends, Escape discards, and focus returns to the text afterwards.
