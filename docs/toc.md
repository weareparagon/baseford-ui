# Table of Contents

Scroll-spy contents whose rail steps with nesting and fills as you read.

```bash
npx shadcn@latest add weareparagon/baseford-ui/toc
```

Source: [components/ui/toc.tsx](../components/ui/toc.tsx)

## Usage

```tsx
import { TableOfContents, useHeadings } from "@/components/ui/toc";

const article = useRef<HTMLElement>(null);
const headings = useHeadings(article); // h2[id], h3[id]

<article ref={article}>…</article>
<TableOfContents items={headings} offset={72} className="sticky top-16" />
```

## Props

### TableOfContents

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `{ id: string; title: string; level: number }[]` |  | Headings in page order. Levels are relative: the shallowest sits on the rail, deeper ones step in 10px each. |
| `root` | `RefObject<HTMLElement \| null>` |  | The element that scrolls. Leave it out when the window scrolls. |
| `offset` | `number` | `72` | Distance from the top of the scroll area at which a heading counts as reached: your sticky header's height plus a little. |
| `updateHash` | `boolean` | `true` | Writes the chosen section to the URL with replaceState, so Back still leaves the page. |
| `label` | `ReactNode` | `"On this page"` | The quiet label above the list, also the nav's name. null hides it. |
| `backToTop` | `boolean` | `true` | Shows a Back to top link once you're most of a screen down. |
| `onActiveChange` | `(id: string \| null) => void` |  | Called when the section you're reading changes. |

### useHeadings

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `container` (required) | `RefObject<HTMLElement \| null>` |  | Where to look. Returns TocItem[] and re-reads when the content changes. |
| `selector` | `string` | `"h2[id], h3[id]"` | Which headings count. They need ids to link to. |

## Behavior

- The active section is the last heading past the offset line; at the very bottom of the page the last heading on screen wins, so short final sections still light up.
- Clicking scrolls smoothly and locks the indicator to the target, so it goes straight there instead of flickering through every section on the way; a wheel or touch releases the lock.
- After a jump, focus moves to the heading (without scrolling again), so the next Tab continues from the section you chose.
- A contents list taller than its box keeps the active entry in view by scrolling itself, never the page.

## Motion

- One thumb slides along the rail to the active entry on the snappy spring (520/38), following the diagonal steps into and out of nested sections.
- Above it the rail fills in a brighter line as you read, tied directly to scroll so it never lags; inside the active row it grows with your progress through that section.
- Reduced motion jumps the thumb, scrolls instantly on click, and fades Back to top in without the 4px rise.

## Accessibility

- A nav named by its label, with real links to each heading; the current one carries aria-current="location".
- Modified clicks (⌘, Ctrl, Shift, middle) are left to the browser, so opening a section in a new tab still works.
- The rail is decorative and aria-hidden; the active entry is also marked by weight and color of its text.
