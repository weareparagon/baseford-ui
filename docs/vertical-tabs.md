# Vertical Tabs

Settings-style side list with a gliding highlight that folds into a select.

```bash
npx shadcn@latest add weareparagon/baseford-ui/vertical-tabs
```

Source: [components/ui/vertical-tabs.tsx](../components/ui/vertical-tabs.tsx)

## Usage

```tsx
import {
  VerticalTabs, VerticalTabsLabel, VerticalTabsList, VerticalTabsPanel, VerticalTabsPanels, VerticalTabsTab,
} from "@/components/ui/vertical-tabs";

<VerticalTabs defaultValue="profile">
  <VerticalTabsList aria-label="Settings">
    <VerticalTabsLabel>Account</VerticalTabsLabel>
    <VerticalTabsTab value="profile" icon={<User />}>Profile</VerticalTabsTab>
    <VerticalTabsTab value="billing" icon={<CreditCard />} hint="Pro">Billing</VerticalTabsTab>
  </VerticalTabsList>
  <VerticalTabsPanels>
    <VerticalTabsPanel value="profile">…</VerticalTabsPanel>
    <VerticalTabsPanel value="billing">…</VerticalTabsPanel>
  </VerticalTabsPanels>
</VerticalTabs>
```

## Props

### VerticalTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The open section, controlled. |
| `defaultValue` | `string \| null` | `null` | The section open on first render. Without it nothing is open until one is picked. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when a section is picked from the list or the select. |
| `collapseBelow` | `"sm" \| "md"` | `"sm"` | Container width where the list becomes a select: 480px, or 640px for long labels. |

### VerticalTabsList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` (required) | `string` |  | Names the list, and the select that stands in for it on narrow widths. |
| `activateOnFocus` | `boolean` | `true` | Arrow keys open the section they land on. |

### VerticalTabsTab

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Matches the panel it opens. |
| `icon` | `ReactNode` |  | 16px icon before the label. Brightens with the row. |
| `hint` | `ReactNode` |  | Right-aligned meta: a member count, a plan, why it is locked. |
| `disabled` | `boolean` | `false` | Dimmed, including its hint and its option in the select. |

### VerticalTabsLabel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | A mono group heading between tabs. Hidden from screen readers and from the select. |

### VerticalTabsPanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | The tab that opens this panel. |
| `keepMounted` | `boolean` | `false` | Keep a hidden panel in the DOM, to preserve form state. |

## Behavior

- The layout reads its own width with a container query, not the viewport, so it folds into a select inside a narrow sheet on a wide screen too.
- Tabs register their label, icon and hint, so the select offers exactly the same sections in the same order without being described twice.
- The active label turns medium weight inside a box that already reserved the bold width, so hints never nudge sideways.
- The outgoing panel leaves the flow as it fades, so the content column never holds two panels' height at once.

## Motion

- The active pill slides and resizes over 240ms on ease-in-out-quart; a fainter hover wash glides between rows in 150ms, and appears in place instead of sliding in from its last position.
- Panels arrive 6px from the direction of the section picked, in 220ms on ease-out-expo, and leave in 120ms.
- Keyboard switches are instant. Reduced motion keeps the fades and drops the travel.

## Accessibility

- A vertical Base UI tablist: Up and Down move and open sections, Home and End jump, Tab moves into the panel.
- On narrow widths it is a Base UI select labeled with the list's aria-label, with the check on the current section.
- Group labels are presentational; the hover wash follows the mouse only, never touch.
