# Unit Field

A measurement input whose unit switches and converts while the base value never drifts.

```bash
npx shadcn@latest add weareparagon/baseford-ui/unit-field
```

Source: [components/ui/unit-field.tsx](../components/ui/unit-field.tsx)

## Usage

```tsx
import { UnitField, unitSets } from "@/components/ui/unit-field";

// value, min and max are in the set's base unit (kPa).
<UnitField
  label="Tire pressure"
  units={unitSets.pressure}
  defaultUnit="psi"
  value={kpa}
  onValueChange={setKpa}
  min={1379}
  max={1448}
  dualReadout
/>
```

## Props

### UnitField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `ReactNode` |  | Visible label. |
| `units` (required) | `UnitSet` |  | A built-in set or { base, units: [{ id, label, name, factor, offset, precision, step, aliases }] }. |
| `value` | `number \| null` |  | The value in the base unit. Controlled. |
| `defaultValue` | `number \| null` | `null` | Uncontrolled starting value, in the base unit. |
| `onValueChange` | `(value: number \| null) => void` |  | Reports the base-unit value. Not called when only the unit changes. |
| `unit` | `string` |  | Id of the displayed unit. Controlled. |
| `defaultUnit` | `string` | `units.base` | Unit shown first. |
| `onUnitChange` | `(unit: string) => void` |  | Called when the unit is switched, typed or pasted. |
| `min` | `number` |  | Lower limit in the base unit. Typing below it is flagged; steppers stop at it. |
| `max` | `number` |  | Upper limit in the base unit. |
| `dualReadout` | `boolean \| string` | `false` | Show the value in a second unit beneath. true picks the next unit in the set. |
| `description` | `ReactNode` |  | Hint under the field; a range message replaces it. |
| `error` | `ReactNode` |  | An error from outside. Takes the hint's place and marks the field invalid. |
| `locale` | `string` | `browser language` | Decides decimal and grouping marks for parsing and display. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. |
| `disabled` | `boolean` | `false` | Disables the input, unit selector and steppers. |
| `readOnly` | `boolean` | `false` | Shows the value with a fixed unit and no steppers. |
| `required` | `boolean` | `false` | Marks the label and sets aria-required. |
| `name` | `string` |  | Submits the base-unit value under this name. |
| `rangeMessage` | `(kind: "min" \| "max", limit: string) => string` |  | Builds the out-of-range message; limit is formatted in the current unit. |

### convert

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(value, from, to, set?)` | `number` |  | Pure conversion through the base: units as objects, or ids plus the set. Handles offsets (°F/°C). Never rounds. |

### parseQuantity

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(text, locale?, units?)` | `{ value: number \| null; unit: Unit \| null }` |  | Reads "1,250.5 psi" or "1.250,5": locale-aware marks, optional trailing unit matched by label, id or alias. |

### unitSets

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pressure, length, temperature, mass, dimension, distance, volume, torque` | `UnitSet` |  | kPa/psi/bar, m/ft, °C/°F, kg/lb, mm/in, km/NM/mi, L/gal, N·m/lbf·ft/lbf·in. The first unit is the base. |

## Behavior

- The base-unit value is the record. Switching units only changes what is shown, so psi → bar → psi returns the same number and onValueChange stays silent.
- Limits are compared at display precision: a reading shown as 200.0 psi is never "below the 200.0 psi minimum". Out-of-range input is kept and flagged, not clamped.
- Typing or pasting a unit ("1,250.5 kPa", "32psi") selects it and leaves the number. When both a comma and a point appear, the last is the decimal mark.
- Steppers and arrows land on the unit's own step grid and stop at the limits; holding a stepper repeats after 400ms.
- The unit trigger is as wide as the longest label, so the number does not shift when the unit changes.

## Motion

- On a unit switch the converted number arrives with a 150ms fade and 4px rise on the expo ease-out; the unit list grows from its trigger in 150ms.
- Typing, arrow keys and steppers change the number instantly.
- Reduced motion keeps the fade and drops the rise and the popup scale.

## Accessibility

- A labelled text input with role spinbutton: value, limits and "204.9 pounds per square inch" as value text, all in the current unit.
- Up/Down step, Shift or Page keys step by ten, Home/End go to the limits. The unit selector is a listbox with typeahead.
- The range message is linked with aria-describedby, announced politely, and carries a glyph as well as color.
