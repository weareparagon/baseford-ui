# Saved Views

Table views as tabs that show filter drift and offer Save or Reset in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/saved-views
```

Source: [components/ui/saved-views.tsx](../components/ui/saved-views.tsx)

## Usage

```tsx
import { SavedView, SavedViews, useSavedViews } from "@/components/ui/saved-views";

const saved = useSavedViews({
  views: [
    { id: "all", name: "All work orders", filters: {}, locked: true },
    { id: "overdue", name: "Overdue", filters: { overdue: true } },
  ],
});

<SavedViews {...saved.rootProps} controls="work-orders">
  {saved.views.map((view) => (
    <SavedView key={view.id} value={view.id} locked={view.locked} count={countFor(view.filters)}>
      {view.name}
    </SavedView>
  ))}
</SavedViews>

// saved.filters is what the table shows; saved.setFilters is what the filter bar calls.
<WorkOrders id="work-orders" filters={saved.filters} />
```

## Props

### SavedViews

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| null` |  | The current view, controlled. |
| `defaultValue` | `string \| null` | `null` | The current view on first render, uncontrolled. |
| `onValueChange` | `(value: string) => void` |  | Called when a view is picked. |
| `modified` | `boolean` | `false` | The live filters differ from the current view. Shows the dot and the in-place actions. |
| `onSave` | `(value: string) => void` |  | Shows Save beside a modified view and is called when it is pressed. |
| `onSaveAsNew` | `(value: string) => void` |  | Offered instead of Save when the modified view is locked. |
| `onRevert` | `(value: string) => void` |  | Shows Reset beside a modified view: put the filters back to what it has saved. |
| `onNewView` | `() => void` |  | Shows the pinned New view button. It collapses to its icon in a narrow container. |
| `editing` | `string \| null` |  | The view being renamed in place, controlled. Set it to a new view's value to open its name straight away. |
| `onEditingChange` | `(value: string \| null) => void` |  | Called when a rename starts or ends. |
| `onRename` | `(value: string, name: string) => void` |  | Enables rename (double-click, F2, menu). Called with the trimmed name when it changed. |
| `onDuplicate` | `(value: string) => void` |  | Adds Duplicate to each view's menu. |
| `defaultView` | `string` |  | The view that opens first; its menu row reads Default view. |
| `onDefaultChange` | `(value: string) => void` |  | Adds Set as default to each view's menu. |
| `onDelete` | `(value: string) => void` |  | Adds Delete view to each menu. Disabled on locked views and on the last one left. |
| `activateOnFocus` | `boolean` | `false` | Arrow keys apply the view they land on. Off because applying a view usually runs a query. |
| `controls` | `string` |  | The id of the table the views filter, set as aria-controls on every tab. |
| `label` | `string` | `"Saved views"` | Accessible name of the tab list. |
| `saveLabel / saveAsNewLabel / resetLabel / newViewLabel` | `string` |  | The words on the actions, for translation. |

### SavedView

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Unique within the row. |
| `children` | `ReactNode` |  | The view's name. |
| `name` | `string` |  | The plain-text name, needed only when children is not a string. |
| `count` | `number` |  | Records in the view. Rolls digit by digit when it changes. |
| `icon` | `ReactNode` |  | A 14px icon before the name. |
| `locked` | `boolean` | `false` | A built-in view: no rename, no overwrite, no delete. |
| `disabled` | `boolean` | `false` | Dimmed and skipped by click and arrow keys. |

### useSavedViews

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `views` (required) | `{ id, name, filters, locked? }[]` |  | The views to start with, at least one. |
| `defaultView` | `string` |  | The view that opens first. Defaults to the first one. |
| `isEqual` | `(a: F, b: F) => boolean` | `JSON equality` | How the live filters are compared with a view's saved ones. |
| `onChange` | `({ views, defaultView }) => void` |  | Called after every change to the list or the default: the place to persist. |
| `returns` | `object` |  | views, value, active, filters, setFilters, modified, select, create, save, reset, rename, duplicate, setDefault, remove and rootProps to spread onto SavedViews. |

## Behavior

- Save and Reset appear beside the view they act on, not at the far end of the row, and the row scrolls to keep them in sight. A locked view offers Save as new instead of Save.
- Rename edits the name where it stands: the field is exactly as wide as the text being typed. Enter or clicking away keeps it, Escape or an empty name puts the old one back.
- Deleting the current view hands selection and focus to its neighbor. The hook's remove returns the deleted view so the app can offer an undo, and never removes the last view.
- Duplicating the current view copies the live filters, so unsaved changes travel into the copy; new and duplicated views open with their name selected for typing.
- When the views outgrow the row it scrolls sideways under edge fades while New view stays pinned.

## Motion

- One 2px signal line is measured from the current view and springs to the next (snappy, about 150ms); a resize mid-glide retargets the spring. Keyboard picks jump.
- The modified dot pops in on the pop spring in the gap after the name, so nothing shifts; Save and Reset open their width in 180ms and close in 120ms.
- New views open their width in 200ms and deleted ones close in 140ms, so neighbors slide instead of jumping. Counts roll.
- Reduced motion: the line jumps, widths change at once, and only short opacity fades remain.

## Accessibility

- A tablist of tabs with aria-selected and, with `controls`, aria-controls. Left/Right/Home/End move focus, Enter or Space applies the view, F2 renames, Shift+F10 or the context-menu key opens the view's menu.
- Tab order runs current view, its options button, Save, Reset, New view. The menu is a Base UI menu; right-click opens it too.
- A modified view reads “unsaved filter changes”; saves, resets, renames, duplicates and deletes are announced in a polite live region.
- Focus is never dropped: it returns to the tab after a rename, a save or a reset, and moves to the neighbor after a delete.
