# User Menu

Avatar menu with presence, a sliding theme control and a sign-out that waits.

```bash
npx shadcn@latest add weareparagon/baseford-ui/user-menu
```

Source: [components/ui/user-menu.tsx](../components/ui/user-menu.tsx)

## Usage

```tsx
import { UserMenu, UserMenuItem } from "@/components/ui/user-menu";

<UserMenu
  user={{ name: "J. Lindqvist", email: "j.lindqvist@dc-north.example", image: "/crew/lindqvist.jpg" }}
  status={status}
  onStatusChange={setStatus}
  theme={theme}
  onThemeChange={setTheme}
  onSignOut={() => signOut()}
>
  <UserMenuItem icon={<User />} shortcut="⇧⌘P" onClick={openProfile}>Profile</UserMenuItem>
  <UserMenuItem icon={<Settings />} shortcut="⌘," href="/settings">Settings</UserMenuItem>
</UserMenu>
```

## Props

### UserMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `user` (required) | `{ name: string; email: string; image?: string }` |  | Shown in the header. Without an image the avatar falls back to initials at the same size. |
| `status` | `"online" \| "away" \| "busy" \| "offline"` |  | Presence dot on the avatar. |
| `onStatusChange` | `(status: UserStatus) => void` |  | With status, adds a status submenu. |
| `theme` | `"light" \| "dark" \| "system"` |  | With onThemeChange, adds the segmented theme control. |
| `onThemeChange` | `(theme: Theme) => void` |  | Called on a pick. The menu stays open so the change can be seen. |
| `onSignOut` | `() => void \| Promise<unknown>` |  | Adds Sign out last. A promise keeps the menu open with a spinner; a rejection says so in place. |
| `open` | `boolean` |  | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Initial open state when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the menu opens or closes. |
| `side` | `"top" \| "bottom" \| "left" \| "right"` | `"bottom"` | Which side of the avatar the menu opens on; use top at the foot of a sidebar. |
| `align` | `"start" \| "center" \| "end"` | `"end"` | Alignment against the avatar. |
| `size` | `number` | `32` | Trigger avatar size in pixels. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Portal container. Defaults to document.body. |

### UserMenuItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | `ReactNode` |  | 16px icon before the label. |
| `shortcut` | `string` |  | Key hint on the right, hidden on touch. Display only; bind the key yourself. |
| `href` | `string` |  | Renders a link item. |
| `external` | `boolean` | `false` | Opens in a new tab with noopener and shows an arrow that nudges on highlight. |
| `onClick` | `(event) => void` |  | Runs the action; the menu closes after. |

### UserAvatar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | Used for the initials fallback. |
| `src` | `string` |  | Image URL. Initials show until it loads or if it fails. |
| `size` | `number` | `32` | Pixel size; the dot scales with it. |
| `status` | `UserStatus` |  | Adds the presence dot, ringed in --avatar-ring (the surface color). |

## Behavior

- Theme and status picks keep the menu open, so the thumb can be watched sliding and the page seen changing behind it; everything else closes on select.
- Sign out waits for its promise with a spinner in place of the icon; a failure reads “Couldn’t sign out. Try again” on the same row instead of closing silently.
- The status submenu flips to whichever side has room, so a menu opened from the right edge of a header never covers itself.
- Long names and emails truncate in the header; the avatar keeps its 44px touch target through a pseudo-element without changing its drawing.

## Motion

- The popup grows from the avatar (scale 0.96 and 4px) in 180ms on the expo ease-out, closes in 120ms, and is instant when opened from the keyboard.
- One highlight glides between rows on the follow spring; the theme thumb slides between segments on the snappy spring (520 / 38).
- The presence dot morphs in 200ms: busy draws a bar across it, invisible hollows it, the color cross-fades. Reduced motion keeps color changes and drops the slides and scales.

## Accessibility

- The trigger is a button named “Account: Riley Santos, Active”. Arrows move through every row including the theme segments, which are menuitemradio items named “Dark theme”.
- Status is a radio submenu opened with the right arrow; Escape closes one level at a time and focus returns to the avatar.
- Sign-out progress and failure are announced through a polite live region.
