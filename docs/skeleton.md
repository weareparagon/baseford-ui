# Skeleton

Bones sized to your text’s line box, lit by one shared slow sweep.

```bash
npx shadcn@latest add weareparagon/baseford-ui/skeleton
```

Source: [components/ui/skeleton.tsx](../components/ui/skeleton.tsx)

## Usage

```tsx
import { Skeleton, SkeletonCircle, SkeletonLine, SkeletonRow } from "@/components/ui/skeleton";

// A preset, shaped like a list row.
<SkeletonRow count={3} label="Loading crew" />

// Or compose the exact shape of what's coming.
<Skeleton label="Loading profile" className="flex items-center gap-3">
  <SkeletonCircle size={40} />
  <div className="flex-1">
    <SkeletonLine className="text-[13px] leading-[18px]" width="40%" />
    <SkeletonLine className="text-[12px] leading-[18px]" width="64%" />
  </div>
</Skeleton>
```

## Props

### Skeleton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `animation` | `"shimmer" \| "pulse" \| "static"` | `"shimmer"` | A slow light sweep (2.8s), a slow opacity pulse (2.4s), or none. Every bone inside follows it. |
| `label` | `string` | `"Loading"` | What is loading, read by screen readers: "Loading work orders". |

### SkeletonLine

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `string \| number` | `"100%"` | Width of the line, or of the last line in a paragraph (62% by default there). Numbers are pixels. |
| `lines` | `number` | `1` | Render a paragraph of this many lines with gently varied widths. |
| `className` | `string` |  | Give it the real text's size and leading, e.g. text-[13px] leading-[18px]; the line takes exactly that height. |

### SkeletonCircle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `number` | `32` | Diameter in pixels. Match the avatar it stands in for. |

### SkeletonBlock

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Full width, 96px tall and rounded-lg until your classes say otherwise; defaults sit below utilities so yours always win. |

### SkeletonRow

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | `number` | `3` | Rows to draw. Widths vary per row so it reads as a list, not a stamp. |
| `avatar` | `boolean` | `true` | A 32px circle at the start. |
| `meta` | `boolean` | `true` | A quieter 12px line under the name. |
| `trailing` | `boolean` | `true` | A short value at the end: a time, a role, an amount. |

### SkeletonCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `media` | `boolean \| number` | `true` | Media on top: true for 16:9, a number for another width-to-height ratio, false for none. |
| `lines` | `number` | `2` | Body lines under the 15px title. |
| `footer` | `boolean` | `true` | Avatar, name and an action button along the bottom. |

### SkeletonTable

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `number` | `5` | 36px rows. |
| `columns` | `number` | `4` | The first column is widest; the last is right-aligned like a number column. |
| `header` | `boolean` | `true` | Draw a header row. Pass false and render your real headers, which are known before the data. |

## Behavior

- SkeletonLine is exactly one line-height tall and draws a bar the height of the letters, so a line set to the real text's size and leading is replaced without a pixel of movement.
- Widths come from a fixed pattern, not Math.random, so server and client agree and a reload doesn't reshuffle the shapes.
- Presets used alone bring their own busy container; inside a Skeleton they join it instead of nesting another.
- Bones are the foreground at 7% alpha, so they read on frame, raised or any surface in either theme without per-surface tokens.

## Motion

- Shimmer: one 9% highlight crosses the viewport every 2.8s, linear. The gradient is pinned to the viewport, so every bone is lit by the same pass instead of each flashing on its own.
- Pulse: opacity 1 → 0.5 → 1 over 2.4s, ease-in-out. The container fades in over 240ms so a skeleton never snaps onto the screen.
- Reduced motion drops both the sweep and the pulse; the bones sit still.

## Accessibility

- The container has aria-busy="true" and a visually hidden label naming what is loading; every bone is aria-hidden.
- Nothing inside is focusable, so keyboard users skip straight past a region that isn't ready.
