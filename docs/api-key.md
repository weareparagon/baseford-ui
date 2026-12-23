# API Key

Masked secret that scrambles into view, copies, and regenerates behind a confirm.

```bash
npx shadcn@latest add weareparagon/baseford-ui/api-key
```

Source: [components/ui/api-key.tsx](../components/ui/api-key.tsx)

## Usage

```tsx
import { ApiKey } from "@/components/ui/api-key";

<ApiKey
  name="BMS gateway, Hall 2"
  prefix="hw_demo_"
  last4="4f2a"
  createdAt={key.createdAt}
  lastUsedAt={key.lastUsedAt}
  onReveal={() => api.keys.reveal(key.id)}
  onRegenerate={() => api.keys.roll(key.id).then((k) => k.secret)}
/>
```

## Props

### ApiKey

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `ReactNode` |  | What the key is for. |
| `value` | `string` |  | The full secret, when you may show it. Read on mount; change the key prop to swap keys. |
| `last4` | `string` |  | Last four characters, for keys you only hold the mask of. |
| `prefix` | `string` | `""` | Stays readable in the mask and never scrambles. |
| `onReveal` | `() => Promise<string>` |  | Fetch the secret on reveal or copy, when value isn't given. |
| `once` | `boolean` | `false` | Show value as a brand-new key: revealed, with the won’t-see-it-again warning. |
| `onDismissOnce` | `() => void` |  | Called on “I’ve saved it”. The secret is dropped from memory after this. |
| `onRegenerate` | `() => Promise<string>` |  | Resolve with the new secret. Shown behind a confirm; a rejection keeps the old key and says so. |
| `createdAt` | `Date \| string \| number` |  | Shown as an absolute date. |
| `lastUsedAt` | `Date \| string \| number \| null` |  | Relative when recent, absolute after a week. null reads Never used. |
| `container` | `HTMLElement \| ref` |  | Portal target for the confirm popover. |

### useScramble

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `initial` (required) | `string` |  | Returns [text, run(from, to, { duration, instant, keep })] for your own decode effects. |

### maskKey

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(key, prefix?)` | `(key: string, prefix?: string) => string` |  | Prefix, dots and the last four, the same length as the key. |

## Behavior

- The mask is as long as the key and the field wraps anywhere, so revealing never reflows and a long key wraps instead of hiding its end.
- A regenerated key is shown once: revealed, edged in warning, Regenerate locked, and focus moved to Copy. “I’ve saved it” drops the secret for good.
- The confirm can't be dismissed while the request is in flight, and a failure keeps the old key with the reason inside the popover.
- Copy works without revealing: it copies the held secret, or fetches it through onReveal at press time.

## Motion

- Reveal decodes left to right in 520ms (640ms for a new key): hidden glyphs churn every 45ms until the sweep reaches them, while the prefix and last four stay still.
- Hiding is instant. The eye icon swaps on the pop spring; the regenerate arrow winds back a half turn while the confirm is open.
- The once-only warning opens its height in 280ms and closes in 180ms. Reduced motion swaps the text at once and keeps only fades.

## Accessibility

- The masked field is announced as “Hidden key ending in 4f2a”; the reveal button is a toggle with aria-pressed and names its action.
- The confirm is a Base UI popover with a title and description; focus starts on Cancel so Enter never regenerates by accident.
- The once-only warning is a status region linked to the key with aria-describedby.
