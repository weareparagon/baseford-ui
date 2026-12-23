# Accordion

Stacked sections that grow to fit, with answers find-in-page can still reach.

```bash
npx shadcn@latest add weareparagon/baseford-ui/accordion
```

Source: [components/ui/accordion.tsx](../components/ui/accordion.tsx)

## Usage

```tsx
import { Accordion, AccordionItem, AccordionTrigger, AccordionPanel } from "@/components/ui/accordion";

<Accordion defaultValue={["release"]}>
  <AccordionItem value="release">
    <AccordionTrigger>What must be checked before a machine runs unattended?</AccordionTrigger>
    <AccordionPanel>Spindle warm-up complete and tool life under 85% for every tool.</AccordionPanel>
  </AccordionItem>
  <AccordionItem value="alarm">
    <AccordionTrigger>Who is paged when a machine stops overnight?</AccordionTrigger>
    <AccordionPanel>The on-call setter, after 5 minutes stopped.</AccordionPanel>
  </AccordionItem>
</Accordion>

// Several open at once, bare rows, a plus that becomes a minus.
<Accordion multiple variant="flush" indicator="plus">…</Accordion>
```

## Props

### Accordion

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultValue` | `Value[]` |  | Items open on first render, by value. Uncontrolled. |
| `value` | `Value[]` |  | Open items, controlled. Pair with onValueChange. |
| `onValueChange` | `(value: Value[], details) => void` |  | Called with the new list of open items. |
| `multiple` | `boolean` | `false` | Let several items stay open. Otherwise opening one closes the other. |
| `variant` | `"card" \| "flush"` | `"card"` | A bordered card with hairlines between items, or bare rows aligned to the page column. |
| `indicator` | `"chevron" \| "plus"` | `"chevron"` | A chevron that turns over, or a plus that becomes a minus. |
| `hiddenUntilFound` | `boolean` | `true` | Keep closed panels in the DOM as hidden="until-found" so find-in-page searches them and opens the match. |
| `disabled` | `boolean` | `false` | Disable every item. |

### AccordionItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `Value` |  | Identifies the item in value and defaultValue. Generated when omitted. |
| `disabled` | `boolean` | `false` | Dims the row and ignores presses, but stays readable. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called when this item opens or closes. |

### AccordionTrigger

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` (required) | `ReactNode` |  | The title. Wraps rather than truncates. |
| `icon` | `ReactNode` |  | 16px icon before the title. The panel's text indents to line up under the title. |
| `hint` | `ReactNode` |  | Short trailing text or a count before the indicator, in tabular figures. |
| `level` | `2 \| 3 \| 4 \| 5 \| 6` | `3` | Heading level wrapping the button, to keep the page outline right. |

### AccordionPanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `contentClassName` | `string` |  | Classes for the padded inner box that holds the content. |
| `keepMounted` | `boolean` | `false` | Keep the closed panel mounted (ignored while hiddenUntilFound is on). |

## Behavior

- Closed answers stay in the DOM as hidden="until-found": ⌘F finds text inside them and opens the panel that holds the match.
- Height is measured, never guessed with max-height, and returns to auto once open, so content that grows inside an open panel is never clipped.
- Long titles wrap with a balanced last line; the icon, hint and indicator stay beside the first line instead of floating to the middle.
- Interrupting a panel mid-open reverses it from where it is, because every part is a CSS transition rather than a keyframe.

## Motion

- Height opens in 260ms on ease-out-quart and closes in 200ms on ease-in-out-quart.
- The text follows 60ms behind the height, fading up 4px over 280ms on ease-out-expo, so words never slide out from under the clip; on close it fades in 140ms before the height shuts.
- The chevron turns over in 260ms and leans 1px toward where it will go on hover; the plus lays its upright stroke flat and fades it, so the minus is never drawn twice.
- Reduced motion drops the height transition, the rotation and the 4px travel, keeping only the text's fade.

## Accessibility

- Each trigger is a native button inside a heading (h3 by default), with aria-expanded and aria-controls pointing at its region.
- Tab moves between triggers; Enter and Space toggle. Disabled items stay readable but ignore input.
- Hints are part of the button's name, so “Domains 2” is read as one control.
