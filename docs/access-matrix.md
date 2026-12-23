# Access Matrix

Roles against permissions as a keyboard grid with tri-state cells and a staged save.

```bash
npx shadcn@latest add weareparagon/baseford-ui/access-matrix
```

Source: [components/ui/access-matrix.tsx](../components/ui/access-matrix.tsx)

## Usage

```tsx
import { AccessMatrix, type AccessGroup, type AccessRole } from "@/components/ui/access-matrix";

const roles: AccessRole[] = [
  { id: "tech", label: "Technician" },
  { id: "insp", label: "Inspector" },
];

const groups: AccessGroup[] = [
  {
    id: "wo",
    label: "Work orders",
    permissions: [
      { id: "wo.view", label: "View work orders" },
      { id: "wo.close", label: "Close a work order" },
    ],
  },
];

<AccessMatrix
  caption="Roles and permissions"
  roles={roles}
  groups={groups}
  defaultValue={{ "wo.view": { tech: "granted", insp: "granted" } }}
  locked={lockedReason}
  onSave={(next, changes) => api.saveRoles(changes)}
/>
```

## Props

### AccessMatrix

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `roles` (required) | `AccessRole[]` |  | The columns. For people against resources, pass people here. |
| `groups` (required) | `AccessGroup[]` |  | Collapsible sections of rows: { id, label, permissions }. |
| `caption` (required) | `string` |  | Names the grid for assistive tech. |
| `value` | `AccessMatrixValue` |  | The saved matrix: permission id → role id → state. Edits are a draft on top of it. |
| `defaultValue` | `AccessMatrixValue` | `{}` | The saved matrix when uncontrolled. |
| `onValueChange` | `(value: AccessMatrixValue) => void` |  | Called with the new matrix once a save succeeds. |
| `onSave` | `(next, changes) => void \| Promise<void>` |  | Persist the draft. A rejected promise keeps the draft and turns the bar into a retry. |
| `onChangesChange` | `(changes: AccessChange[]) => void` |  | Called whenever the set of unsaved edits changes, e.g. to guard navigation. |
| `triState` | `boolean` | `false` | Cells cycle inherited → granted → denied. A permission's own triState overrides it. |
| `inherits` | `(permission, role) => "granted" \| "denied"` |  | What an inherited cell resolves to, drawn faintly inside its dashed box. |
| `locked` | `(permission, role) => string \| false` |  | Return the reason a cell can't change. Shown on hover and focus, and read out. Keep the function stable on large matrices. |
| `collapsed` | `string[]` |  | Controlled ids of collapsed groups. |
| `defaultCollapsed` | `string[]` | `[]` | Groups collapsed on first render. |
| `onCollapsedChange` | `(groupIds: string[]) => void` |  | Called when a group opens or closes. |
| `readOnly` | `boolean` | `false` | Show the matrix without the header checkboxes or any editing. |
| `size` | `"sm" \| "md"` | `"md"` | 32px or 40px rows. |
| `columnWidth` | `number` | `76` | Pixel width of each role column. |

### AccessPermission

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `id` (required) | `string` |  | Stable id, the key in the value. |
| `label` (required) | `string` |  | The row's name. Truncates; the full text is its title. |
| `description` | `string` |  | A longer sentence used as the title instead of the label. |
| `triState` | `boolean` |  | Make just this row tri-state, or just this row binary. |

### applyAccessChanges

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(value, changes)` | `AccessMatrixValue` |  | A saved matrix with a list of changes applied, for optimistic updates outside the component. |

## Behavior

- Edits are a draft. Changed cells fold their corner and take a wash, the group shows how many changed, and a bar under the grid counts them with Save and Discard. A cell set back to its saved state stops counting.
- A row or column checkbox grants every unlocked cell; when all are granted it clears them (to denied, or to inherited on tri-state rows). It shows a dash when only some are granted.
- Locked cells keep their state, show a small lock, ignore clicks, Space and the header checkboxes, and explain themselves in a tooltip on hover or keyboard focus.
- A failed save keeps every edit and turns the button into Try again. While saving, the grid is frozen.
- Rows are memoized and events are delegated to the table, so an edit or a focus move redraws one row. 15 roles by 60 permissions (900 cells) stays within a frame per interaction.

## Motion

- Ticks and crosses draw in 150ms on the expo ease-out; the box squashes to 0.86 while pressed.
- The save bar opens by growing its own grid row over 150ms, so the last row of the grid is never covered.
- Arrow-key movement and group collapse are instant. Reduced motion removes the draws, the squash and the bar's growth.

## Accessibility

- role="grid" with one tab stop. Arrows move by cell, Home and End go to the ends of the row, Ctrl+Home and Ctrl+End to the corners, Space or Enter toggles.
- Each cell is named with its row, column and state (“Close a work order, Inspector: Granted, changed from denied”), plus the lock reason when there is one.
- Granted, denied and inherited are three shapes (filled tick, outlined cross, dashed box), never color alone. Header checkboxes use aria-checked with a real mixed state.
- Bulk changes, saves, failures and discards are announced in a polite live region.
