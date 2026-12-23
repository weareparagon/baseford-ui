# Signature Pad

Smooth, speed-weighted ink with undo, a typed alternative and trimmed PNG/SVG export.

```bash
npx shadcn@latest add weareparagon/baseford-ui/signature-pad
```

Source: [components/ui/signature-pad.tsx](../components/ui/signature-pad.tsx)

## Usage

```tsx
import { SignaturePad, type Signature } from "@/components/ui/signature-pad";

const [signature, setSignature] = useState<Signature | null>(null);

<SignaturePad defaultName={user.name} onSignatureChange={setSignature} />
<button disabled={!signature} onClick={async () => upload(await signature!.toPNG())}>
  Certify and sign
</button>
```

## Props

### SignaturePad

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onSignatureChange` | `(signature: Signature \| null) => void` |  | Called after every stroke, undo, clear, mode switch or name edit; null when empty. Signature is { kind, name?, toPNG(), toSVG() }. |
| `label` | `string` | `"Signature"` | The visible label and the pad's accessible name. |
| `allowTyping` | `boolean` | `true` | Offer a Type tab where the name is set large on the signing line. |
| `defaultName` | `string` | `""` | Prefills the typed name, usually from the account. |
| `defaultMode` | `"draw" \| "type"` | `"draw"` | Which tab opens first. |
| `height` | `number` | `168` | Pad height in pixels. The width follows the container. |
| `disabled` | `boolean` | `false` | Dims the pad and ignores input. |
| `error` | `ReactNode` |  | A message from the form ("Sign or type your name to accept"). Replaces the note and turns the border red. |

### Signature

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `toPNG` | `({ color?, scale? }) => Promise<Blob>` |  | Trimmed to the ink with 8px of margin, transparent background, 2× by default. |
| `toSVG` | `({ color? }) => string` |  | The same trimmed signature as an SVG string. Both default to near-black ink, because signatures land on white documents. |

## Behavior

- Points are stored relative to the pad's width, so the signature redraws crisply after a resize, a rotation or a theme switch, and the ink always uses the current text color on screen.
- Undo removes the last stroke; after Clear it brings the whole signature back. The "Sign here" words leave on the first touch and come back when the pad is empty again; the × and the line stay as a guide.
- Exports are trimmed to the ink, so a signature drawn in a corner doesn't arrive with a wide empty margin. Typed signatures export the name set in the interface typeface.
- Right clicks, a second pointer and canceled touches don't leave marks; coalesced pointer events keep fast strokes smooth on 120Hz screens and pens.

## Motion

- The ink has no animation: it follows the pointer 1:1, drawn as quadratic curves through midpoints, 1.1–3.4px wide by speed (or pen pressure) with 72/28 smoothing.
- Clear fades the ink out over 150ms before emptying the canvas. The Draw/Type indicator slides between tabs in 200ms on the in-out curve; notes swap with a 3px rise.
- Reduced motion clears instantly and keeps plain fades for the note and hint.

## Accessibility

- The canvas is a focusable image named "Signature. Empty." or "Signed."; focusing it by keyboard shows how to draw, that T switches to typing, and that ⌘Z or Ctrl+Z undoes. Delete clears.
- Typing is the full keyboard alternative: a labeled text input with autocomplete="name", previewed on the line. Draw and Type are Base UI tabs with arrow key navigation.
- A polite live region announces Signature added, Stroke undone, Signature cleared and Signature restored.
