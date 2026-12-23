# Kbd

Keys written for the reader's platform that press down with the real ones.

```bash
npx shadcn@latest add weareparagon/baseford-ui/kbd
```

Source: [components/ui/kbd.tsx](../components/ui/kbd.tsx)

## Usage

```tsx
import { Kbd } from "@/components/ui/kbd";

<Kbd keys="mod+k" />            // ⌘ K on a Mac, Ctrl K elsewhere
<Kbd keys="g i" variant="ghost" size="sm" />

// Press the caps while the keys are held, and hear about the full combo.
<Kbd keys="mod+enter" listen onMatch={send} />
```

## Props

### Kbd

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keys` | `string \| string[]` |  | A combo joined with + ("mod+shift+p"), a sequence split by spaces ("g i"), or an array of keys. mod is ⌘ on a Mac and Ctrl elsewhere. |
| `children` | `ReactNode` |  | A literal single key, when keys is not set. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 18px, 20px or 28px caps. |
| `variant` | `"keycap" \| "ghost"` | `"keycap"` | A raised cap, or quiet glyphs for menu rows and highlighted items. |
| `joined` | `boolean` | `false` | Draw a combo in one cap (⌘⇧P) instead of one cap per key. |
| `platform` | `"mac" \| "other"` |  | Write the keys for this platform instead of the detected one. |
| `listen` | `boolean` | `false` | Press each cap down while its real key is held. |
| `onMatch` | `(event: KeyboardEvent) => void` |  | Called when the whole shortcut, every step of a sequence, is pressed while listening. |
| `pressed` | `boolean \| ReadonlySet<string>` |  | Force the pressed look: every cap, or the key names held (from useHeldKeys). |

### Helpers

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `usePlatform` | `(override?: Platform) => "mac" \| "other"` |  | The reader's platform. Renders the Mac glyphs on the server and corrects after hydration without a warning. |
| `useHeldKeys` | `(enabled?: boolean, { ignoreWhileTyping? }) => ReadonlySet<string>` |  | The key names held right now, for driving many Kbds from one listener. |
| `matchShortcut` | `(event, keys, platform) => boolean` |  | Whether a keydown is exactly this shortcut: modifiers must match, none extra. |
| `formatShortcut` | `(keys, platform, { spoken? }) => string` |  | "⌘⇧P" or "Ctrl+Shift+P" for titles, or "Command Shift P" for screen readers. |
| `isTypingTarget` | `(target: EventTarget \| null) => boolean` |  | Whether focus is in a field, where single-key shortcuts should stand down. |

## Behavior

- Modifiers are re-ordered the way each platform prints them (⌃⌥⇧⌘ on a Mac, Ctrl+Alt+Shift elsewhere), whatever order they were written in.
- One-character keys draw as squares and words get padding, so ⌘ and ↵ caps match and Backspace never crowds.
- macOS sends no keyup for a key pressed while ⌘ is held, so those caps lift themselves 350ms after the last keydown (auto-repeat keeps them down) and all lift with ⌘. Window blur and a hidden tab release everything.
- Letters and digits are matched by physical key, so ⌥K still reads as K on a Mac, and symbols that need Shift (?) match with or without it.

## Motion

- A held key drops 1px, loses its 2px lower edge and brightens in 50ms; it lifts back in 150ms on the soft ease-out, so it feels sprung rather than animated.
- Only translate, shadow and colors transition. Reduced motion keeps the color change and drops the travel.

## Accessibility

- Renders nested kbd elements as HTML specifies for combos. The glyphs are hidden from screen readers and a spoken label is read instead: "Command Shift P", "G, then I".
- Listening is passive: it never prevents the key's default or steals focus.
