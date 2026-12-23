# Avatar

Photo that fades in once loaded, initials that never flash, presence that morphs.

```bash
npx shadcn@latest add weareparagon/baseford-ui/avatar
```

Source: [components/ui/avatar.tsx](../components/ui/avatar.tsx)

## Usage

```tsx
import { Avatar } from "@/components/ui/avatar";

<Avatar name="Rosa Okafor" src="/crew/okafor.jpg" status="online" />

// Beside a printed name, keep it quiet for screen readers.
<Avatar name="Jonas Lindqvist" alt="" size="sm" />

// Crews, sites and systems are rounded squares.
<Avatar name="Hangar 3" shape="square" size="lg" />
```

## Props

### Avatar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` | `string` |  | Drives the initials, the tone and the accessible name. |
| `src` | `string` |  | Photo URL. Fades in once decoded; cached photos appear at once. |
| `srcSet` | `string` |  | Responsive sources for sharp photos on dense screens. |
| `alt` | `string` | `name` | Accessible name. Pass "" when the name is printed beside it; presence is still announced. |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl" \| number` | `"md"` | 20, 24, 32, 40 or 56px, or any pixel size. Under 24px shows one initial. |
| `shape` | `"circle" \| "square"` | `"circle"` | Circles for people, rounded squares for teams, workspaces and bots. |
| `status` | `"online" \| "away" \| "busy" \| "offline"` |  | Presence dot, punched through the avatar so it works on any surface. |
| `badge` | `ReactNode` |  | Small content for the top-right corner: a count, an app mark. |
| `ring` | `boolean` | `false` | A 2px ring in the surface color for sitting on photos or overlapping. Set the color with the avatar-ring CSS variable; it defaults to the frame. |
| `highlighted` | `boolean` | `false` | A foreground ring with a gap: the selected account, the person speaking. |
| `loading` | `boolean` | `false` | The person hasn't loaded yet. A quiet placeholder of the same size. |
| `tone` | `number` |  | Overrides the tone picked from the name, 0–4. |
| `fallbackDelay` | `number` | `500` | Milliseconds to wait for the photo before showing initials. |
| `onLoadingStatusChange` | `(status: "idle" \| "loading" \| "loaded" \| "error") => void` |  | Follows the photo from request to decode or failure. |

### AvatarPresence

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `status` (required) | `"online" \| "away" \| "busy" \| "offline"` |  | The dot on its own, for status pickers and lists. Morphs between states. |
| `size` | `number` | `10` | Diameter in px. |

### getInitials / avatarTone

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `getInitials(name, max?)` | `(string, 1 \| 2) => string` |  | "Rana Okafor" → "RO", "r.okafor@lathework.example" → "R". Drops parentheticals, keeps accents and emoji whole. |
| `avatarTone(key)` | `(string) => number` |  | A stable 0–4 tone for a name, so a person looks the same on every screen. |

## Behavior

- Initials wait 500ms for the photo, so fast loads go straight from the tone to the face; slow loads show initials, then cross-fade to the photo.
- A photo that fails, or no photo at all, shows initials on a tone picked from the name. No name either, and it draws a person glyph, never an empty circle.
- Photos already in the cache appear without the fade, so revisiting a list doesn't replay it on every face.
- Each presence state has its own shape as well as its color: solid, crescent, bar, hollow. The dot's ring is a real hole, so hover washes and photos show through correctly.

## Motion

- The photo fades in over 300ms on the expo ease-out, settling from 1.06 scale with a 3px blur that clears.
- Presence morphs one path between states in 220ms: the hole grows, flattens into a bar or slides in as a crescent, and the color follows.
- The highlight ring grows in from 1.08 scale over 200ms. Reduced motion drops the scale, blur and morph; states change at once.

## Accessibility

- The avatar is one image with one name (role=img), whatever is showing inside it, and presence is part of that name: "Rana Okafor, online".
- With alt="" beside a printed name it only announces presence, or nothing at all.
- Initials and the dot are aria-hidden, so nothing is read twice.
