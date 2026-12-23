# Page Header

Title, meta and actions that condense in place once the page scrolls.

```bash
npx shadcn@latest add weareparagon/baseford-ui/page-header
```

Source: [components/ui/page-header.tsx](../components/ui/page-header.tsx)

## Usage

```tsx
import {
  PageHeader, PageHeaderBreadcrumbs, PageHeaderHeading, PageHeaderTitle,
  PageHeaderActions, PageHeaderAction, PageHeaderDescription,
  PageHeaderMeta, PageHeaderMetaItem, PageHeaderTabs,
} from "@/components/ui/page-header";

<main className="h-full overflow-y-auto">
  <PageHeader sticky>
    <PageHeaderBreadcrumbs><Breadcrumbs /></PageHeaderBreadcrumbs>
    <PageHeaderHeading>
      <PageHeaderTitle identifier="WO-2231" status={<Badge>Awaiting parts</Badge>}>
        Hydraulic pump replacement
      </PageHeaderTitle>
      <PageHeaderActions>
        <PageHeaderAction onClick={exportOrder}>Export</PageHeaderAction>
        <PageHeaderAction variant="primary" onClick={signOff}>Sign off card</PageHeaderAction>
      </PageHeaderActions>
    </PageHeaderHeading>
    <PageHeaderMeta>
      <PageHeaderMetaItem label="Owner">R. Okafor</PageHeaderMetaItem>
      <PageHeaderMetaItem label="Due">26 Nov, 06:00Z</PageHeaderMetaItem>
    </PageHeaderMeta>
  </PageHeader>
  <TaskCards />
</main>
```

## Props

### PageHeader

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `sticky` | `boolean` | `false` | Pins the header to the top of its scroll container and condenses it once the page has scrolled. |
| `condensed` | `boolean` |  | Controls the condensed state yourself. Leave it out and the header follows the scroll position. |
| `onCondensedChange` | `(condensed: boolean) => void` |  | Called when the scroll position crosses the threshold. |
| `condenseAfter` | `number` | `8` | Pixels of scroll before the header condenses. |
| `offset` | `number` | `0` | Distance from the top of the scroll container when stuck, for a shell that already has a bar there. |

### PageHeaderBreadcrumbs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keep` | `boolean` | `false` | Keep this row while condensed. A slot: bring your own breadcrumb trail. |

### PageHeaderHeading

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | The row that never leaves: the title on the left, the actions on the right. |

### PageHeaderTitle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` | `1 \| 2 \| 3` | `1` | Heading level. The page title is the h1 unless the shell already has one. |
| `identifier` | `ReactNode` |  | A record number set in mono before the title: a work order, a case, a permit. |
| `status` | `ReactNode` |  | A status badge after the title. |

### PageHeaderDescription

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keep` | `boolean` | `false` | Keep the description while condensed. |

### PageHeaderMeta

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keep` | `boolean` | `false` | Keep the meta row while condensed. Renders a dl that wraps. |

### PageHeaderMetaItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | The term: Owner, Updated, Due. |
| `icon` | `ReactNode` |  | A 14px icon before the label. |
| `children` | `ReactNode` |  | The value. Truncates; set in tabular numerals. |

### PageHeaderTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A slot for a tab list. It sits on the header's hairline and stays when condensed. |

### PageHeaderActions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `moreLabel` | `string` | `"More actions"` | Accessible name of the overflow button. |
| `children` (required) | `PageHeaderAction[]` |  | Direct children only, so each can be drawn in the bar and in the overflow menu. |

### PageHeaderAction

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "danger"` | `"secondary"` | One primary per page. Secondary and danger actions fold into the overflow when space is short. |
| `icon` | `ReactNode` |  | A 14px icon before the label. |
| `disabled` | `boolean` | `false` | Disabled in the bar and in the menu. |

### useCondensed

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | Turn the observer off. |
| `onChange` (required) | `(condensed: boolean) => void` |  | Called when the returned sentinel ref leaves or re-enters its scroll container. |

## Behavior

- A sticky header keeps the space it had at full height and condenses inside it, so the content below never moves and the scroll position cannot feed back into the threshold. There is no scroll listener: a sentinel and an IntersectionObserver report the crossing.
- Condensed, the breadcrumbs, description and meta fold away and leave the tab order; the title, its actions and the tabs stay. Pass keep to hold a row.
- The title wraps at full size and truncates to one line when condensed. In a header under 560px wide the condensed line drops the identifier and status so the name keeps the room.
- Under 560px of header width, secondary and danger actions move into one overflow menu and the primary stays in the bar. The header measures itself, not the viewport.
- It finds its own scroll container, so it works in a pane as well as on the page; offset clears a shell bar already pinned above it.

## Motion

- Condensing is one 200ms move on the in-out quart curve: rows fold their height and fade, padding tightens from 12px to 6px and the title steps from 17px to 13.5px. It reverses from wherever it is.
- The overflow menu grows from its button over 150ms on the expo ease-out and leaves in 100ms; actions dip to 0.97 on press in 75ms.
- Reduced motion removes every transition here: the header is simply in one state or the other.

## Accessibility

- A header element with a real heading at the level you choose; meta is a description list of term and value pairs.
- Rows folded by the condensed state are inert, so Tab never lands on something that cannot be seen.
- The overflow is a menu button named by moreLabel: arrows move, Escape closes and returns focus. A danger action stays red in the menu, and its label must say what it does.
