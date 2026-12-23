# Sub Nav

Scrolling link strip with a gliding hover pill, edge fades and arrows.

```bash
npx shadcn@latest add weareparagon/baseford-ui/sub-nav
```

Source: [components/ui/sub-nav.tsx](../components/ui/sub-nav.tsx)

## Usage

```tsx
import { SubNav, SubNavItem } from "@/components/ui/sub-nav";


<SubNav aria-label="Project">
  <SubNavItem render={<Link href="/overview" />} active={pathname === "/overview"}>Overview</SubNavItem>
  <SubNavItem render={<Link href="/issues" />} active={pathname === "/issues"} count={12}>Issues</SubNavItem>
  <SubNavItem render={<Link href="/settings" />} active={pathname === "/settings"}>Settings</SubNavItem>
</SubNav>
```

## Props

### SubNav

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` (required) | `string` |  | Names the nav landmark, so it is distinct from the site navigation. |
| `bordered` | `boolean` | `true` | A hairline under the strip for the current-page bar to sit on. |

### SubNavItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `href` | `string` |  | Where the link goes. Items are real anchors: middle-click and open in new tab work. |
| `active` | `boolean` | `false` | The current page. Sets aria-current and moves the bar under it. |
| `count` | `number` |  | A count after the label, read as “Issues (12)”. |
| `icon` | `ReactNode` |  | 16px icon before the label. |
| `disabled` | `boolean` | `false` | Dimmed, skipped by Tab, and not followable. |
| `render` | `ReactElement` |  | Render your router's link instead of a plain anchor. |

## Behavior

- When the links outgrow the strip it scrolls sideways; the edge with more to show fades out and gains an arrow that pages by 70% of the width.
- The current page scrolls itself clear of the fades on load (instantly) and when it changes (smoothly). Tabbing along does the same, so a focused link is never hidden under an arrow.
- Only the strip scrolls, never the page, however far down the nav sits.
- The bar reads aria-current from the DOM, so it follows whatever sets the active link: a router, a prop or a server render.

## Motion

- One hover pill follows the pointer on a spring (stiffness 650, damping 45) and appears in place, without sliding in from its last spot, when the pointer arrives.
- The current-page bar slides and resizes over 260ms on ease-in-out-quart; arrows scale from 0.9 as they appear. Labels press to 0.97.
- Reduced motion places the pill without travel, scrolls instantly and keeps the fades.

## Accessibility

- A nav landmark with a list of real links; the current one has aria-current="page".
- Links are ordinary Tab stops. The arrows are pointer conveniences, hidden from assistive tech and the Tab order.
- The hover pill tracks the mouse only; on touch the strip swipes natively.
