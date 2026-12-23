# Panel

Titled dashboard region with built-in loading, error, empty and collapsed states.

```bash
npx shadcn@latest add weareparagon/baseford-ui/panel
```

Source: [components/ui/panel.tsx](../components/ui/panel.tsx)

## Usage

```tsx
import {
  Panel, PanelHeader, PanelTitle, PanelActions,
  PanelBody, PanelEmpty, PanelFooter,
} from "@/components/ui/panel";

<Panel loading={isFetching} error={error && "The historian did not answer. Readings are from 14:05Z."} onRetry={refetch}>
  <PanelHeader>
    <PanelTitle>Active alarms</PanelTitle>
    <PanelActions>
      <RefreshButton onClick={refetch} />
    </PanelActions>
  </PanelHeader>
  <PanelBody bleed empty={alarms.length === 0 && <PanelEmpty title="No active alarms" />}>
    <AlarmList alarms={alarms} />
  </PanelBody>
  <PanelFooter>2 unacknowledged</PanelFooter>
</Panel>
```

## Props

### Panel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `3` | Heading level PanelTitle renders at, so the panel fits the page outline it is dropped into. |
| `collapsible` | `boolean` | `false` | Lets the title fold the body and footer away. |
| `open` | `boolean` |  | Controlled open state of a collapsible panel. |
| `defaultOpen` | `boolean` | `true` | Open on first render when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the title is pressed. |
| `loading` | `boolean` | `false` | Draws a thin indeterminate bar along the top edge. Content stays mounted and readable. |
| `error` | `ReactNode` |  | When set, the body shows this message instead of its content. Say what failed and what is stale. |
| `onRetry` | `() => void` |  | Adds a retry button to the error state. It is disabled while loading. |
| `retryLabel` | `string` | `"Retry"` | Label of the retry button. |

### PanelHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The 36px bar across the top. Its hairline goes when the body is folded. |

### PanelTitle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` |  | Overrides the panel's headingLevel for this title. |

### PanelActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | Controls at the end of the header. Keep them 28px so the bar stays 36. |

### PanelBody

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `bleed` | `boolean` | `false` | Drops the 12px padding so a table, chart or map touches the panel's edges. |
| `empty` | `ReactNode` |  | Shown instead of the content when it is given something to render. Usually a PanelEmpty behind a condition. |

### PanelEmpty

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | One line that says there is nothing here. |
| `description` | `ReactNode` |  | Why, or what would fill it. Wraps at about 32 characters. |
| `icon` | `ReactNode` |  | A 16px icon above the title. |
| `children` | `ReactNode` |  | The one action that fills the panel. |

### PanelFooter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A 32px strip for totals, a timestamp or a link. Folds away with the body. |

## Behavior

- Loading never replaces content: a refresh draws a bar on the top edge and leaves the last readings readable. The bar waits 150ms, so a refresh that returns at once shows nothing.
- Error outranks empty, and empty outranks content. The error takes over the body with your message and an optional retry; the header and its actions stay usable.
- Square and hairlined with no shadow, so panels tile edge to edge or sit in a grid with a gap. The body takes the remaining height when the panel is given one.
- The title truncates to one line; actions never shrink. A folded panel is a single clean 36px row with no stray divider.

## Motion

- A collapsible body folds its height over 200ms on the in-out quart curve and shuts in 150ms; the chevron turns a quarter in 150ms on the expo ease-out. Both reverse mid-flight.
- The loading bar is a 2px indeterminate sweep on a 1.4s loop that fades in after its 150ms wait. The retry button's icon spins while the retry is in flight.
- Reduced motion drops the fold and the chevron turn, swaps the sweep for a slow opacity pulse and stills the spinner.

## Accessibility

- A section labelled by its title, which is a real heading at headingLevel. In a collapsible panel the heading holds a disclosure button with aria-expanded; Enter and Space fold it.
- aria-busy is set while loading and a polite status says Loading. The error is an alert, so it is read when it appears.
- A folded body is hidden until found, so the browser's find-in-page can still open it.
