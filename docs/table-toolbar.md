# Table Toolbar

Search, filter, density, view and export in one arrow-key toolbar that reflows.

```bash
npx shadcn@latest add weareparagon/baseford-ui/table-toolbar
```

Source: [components/ui/table-toolbar.tsx](../components/ui/table-toolbar.tsx)

## Usage

```tsx
import {
  TableToolbar, TableToolbarSearch, TableToolbarFilter,
  TableToolbarDensity, TableToolbarExport, tableDensity,
} from "@/components/ui/table-toolbar";

<TableToolbar aria-label="Job tools">
  <TableToolbarSearch value={query} onValueChange={setQuery} placeholder="Search jobs" />
  <TableToolbarFilter options={statusOptions} value={status} onValueChange={setStatus} />
  <TableToolbarDensity value={density} onValueChange={setDensity} />
  <TableToolbarExport onExport={(format) => exportJobs(format)} />
</TableToolbar>

<tr style={{ height: tableDensity[density] }} className="transition-[height] duration-200 ease-in-out-quart" />
```

## Props

### TableToolbar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `aria-label` | `string` |  | Names the toolbar, e.g. "Work order tools". |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Arrow-key axis. |

### TableToolbarSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value / defaultValue` | `string` |  | Controlled or uncontrolled query. |
| `onValueChange` | `(value: string) => void` |  | Called on every keystroke. Debounce your fetch, not the field. |
| `shortcut` | `string \| null` | `"/"` | Key that focuses the field from anywhere; shown as a hint until focused. Ignored while typing elsewhere. |
| `busy` | `boolean` | `false` | Swaps the glass for a spinner in the same spot and sets aria-busy. |
| `placeholder` | `string` | `"Search"` | Also the accessible name unless aria-label is given. |

### TableToolbarFilter

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `{ value, label, group?, count? }[]` |  | Consecutive options with the same group share a heading; count shows on the right. |
| `value / defaultValue` | `string[]` |  | Selected option values. |
| `onValueChange` | `(value: string[]) => void` |  | Called on every tick and on Clear filters. |
| `label` | `string` | `"Filter"` | Trigger label. |

### TableToolbarDensity

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value / defaultValue` | `"compact" \| "comfortable"` | `"comfortable"` | Pair with tableDensity (32 / 44px) on your rows. |
| `onValueChange` | `(value: TableDensity) => void` |  | Called when the other option is pressed. |

### TableToolbarToggle

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` (required) | `{ value, label, icon }[]` |  | Icon-only segments; label is the accessible name and the tooltip. |
| `value / defaultValue` | `string` |  | Always exactly one: pressing the current segment keeps it. |
| `onValueChange` | `(value: string) => void` |  | Called with the new value. |
| `aria-label` (required) | `string` |  | Names the group, e.g. "View". |

### TableToolbarExport

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onExport` (required) | `(format: string) => void \| Promise<unknown>` |  | Return a promise to get Exporting…, Exported and Failed. |
| `formats` | `{ value, label, hint? }[]` | `CSV, JSON` | Menu entries. |
| `label` | `string` | `"Export"` | Resting label. |

### TableToolbarSeparator

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `className` | `string` |  | A 16px hairline between groups. |

## Behavior

- Below a 448px toolbar the search takes its own row and Filter and Export drop to icon buttons, with the active-filter count riding on the corner.
- Escape in the search clears it first; the shortcut never fires while focus is in another field and is consumed so page-level shortcuts don't also run.
- Export shows no spinner for work that finishes inside 150ms, and once shown keeps it for at least 300ms. Every label shares one grid cell so the button never changes width.
- The density and view toggles always hold exactly one value; pressing the current one does nothing.

## Motion

- One pill slides between segments on the snappy spring (520/38); tooltips grow 2px from the trigger in 150ms.
- The filter count badge pops in on the snappy spring and animates its own width, so the search field gives way instead of jumping; the digits roll.
- Export swaps icon and label in place: icon on the pop spring from 0.5 with a 2px blur, label 6px up in 200ms. Rows change height over 200ms on the in-out quart. Reduced motion keeps short fades and snaps heights.

## Accessibility

- A toolbar: one tab stop, arrow keys between controls, and the search field hands focus on at its edges.
- Density and view are toggle groups with aria-pressed segments; each icon segment is named and has a tooltip.
- The filter trigger announces its active count; export results are announced in a polite live region.
