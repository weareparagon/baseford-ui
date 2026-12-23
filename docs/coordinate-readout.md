# Coordinate Readout

A position you can switch between DD, DMS, DDM and MGRS, and copy.

```bash
npx shadcn@latest add weareparagon/baseford-ui/coordinate-readout
```

Source: [components/ui/coordinate-readout.tsx](../components/ui/coordinate-readout.tsx)

## Usage

```tsx
import { CoordinateReadout, CoordinateInput, toMgrs, formatMgrs } from "@/components/ui/coordinate-readout";

<CoordinateReadout lat={38.8977} lon={-77.0365} defaultFormat="mgrs" altitude={18} altitudeRef="MSL" accuracy={3} />

formatMgrs(toMgrs(38.8977, -77.0365)!); // "18SUJ2339407395"

<CoordinateInput onValueChange={(position, format) => setPoint(position)} />
```

## Props

### CoordinateReadout

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `lat` (required) | `number \| null` |  | Degrees, WGS 84, north positive. |
| `lon` (required) | `number \| null` |  | Degrees, WGS 84, east positive. |
| `format` | `"dd" \| "dms" \| "ddm" \| "mgrs"` |  | Controlled format. |
| `defaultFormat` | `CoordinateFormat` | `formats[0]` | Starting format when uncontrolled. |
| `onFormatChange` | `(format: CoordinateFormat) => void` |  | Called when the reader switches. |
| `formats` | `CoordinateFormat[]` | `["dd", "dms", "ddm", "mgrs"]` | What the switcher offers, in order. One format hides the switcher. |
| `precision` | `number \| Partial<Record<CoordinateFormat, number>>` | `1` | Ground resolution in metres (1, 10, 100, 1000), or exact digits per format. |
| `switcher` | `"cycle" \| "menu"` | `"cycle"` | The chip steps to the next format on press, or opens a menu of them. |
| `altitude` | `number \| null` |  | Metres. Shown on a second line. |
| `altitudeUnit` | `"m" \| "ft"` | `"m"` | Display unit; the prop stays in metres. |
| `altitudeRef` | `string` |  | MSL, HAE, AGL. |
| `accuracy` | `number \| null` |  | Horizontal accuracy in metres, shown as ±. |
| `datum` | `string` |  | A datum label for the second line. The maths is WGS 84. |
| `copyable` | `boolean` | `true` | The copy button copies the format on screen. |
| `label` | `string` | `"Position"` | Read before the spoken position. |
| `size` | `"sm" \| "md"` | `"md"` | 12px or 13px mono. |

### CoordinateInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `{ lat, lon } \| null` |  | Controlled position. A change from outside rewrites the field; typing does not. |
| `defaultValue` | `{ lat, lon } \| null` | `null` | Starting position. |
| `onValueChange` | `(value: LatLon \| null, format: CoordinateFormat \| null) => void` |  | The parsed position and the format it was typed in, or null while the text cannot be read. |
| `displayFormat` | `CoordinateFormat` | `"dd"` | How a given value is written into the field. |
| `precision` | `CoordinatePrecision` | `1` | Precision for that writing. |
| `invalidMessage` | `string` |  | Error text when the entry cannot be read. |

### Pure functions

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `toMgrs(lat, lon, digits = 5)` | `Mgrs \| null` |  | WGS 84 to MGRS, truncated to the cell. null outside 80°S to 84°N. |
| `fromMgrs(text)` | `LatLon \| null` |  | An MGRS string, spaced or not, to the centre of the cell it names. |
| `toUtm / fromUtm` | `Utm \| LatLon` |  | Krüger series to the sixth order; sub-millimetre inside a zone. |
| `utmZone / latitudeBand` | `number / string \| null` |  | Zone with the Norway and Svalbard exceptions; band letter C to X. |
| `formatCoordinate(lat, lon, format, precision)` | `{ text, copy, spoken } \| null` |  | What is shown, what is copied and what is read out. |
| `parseCoordinate(text)` | `(LatLon & { format }) \| null` |  | Reads all four formats, either axis first, with symbols or spaces. |

## Behavior

- MGRS truncates to the south-west corner of the cell and never rounds, handles zone 32V over Norway and 31X to 37X over Svalbard, and returns nothing in the polar (UPS) regions, where the readout says Outside the MGRS grid.
- Every offered format is laid out in the same cell, so the box is as wide as the widest and the copy button never moves when the format changes.
- Seconds and minutes carry correctly: 38.9999999° prints 39°00′00.0″, never 38°59′60.0″.
- Copy gives signed decimals for DD (38.89770, -77.03650) and an unspaced reference for MGRS; DMS and DDM copy as shown.
- The input rejects ambiguous entries (one hemisphere letter, minutes of 60 or more, a fraction before the last part) instead of guessing, and flags them on blur, not while typing.

## Motion

- On a format change the value fades and rises 4px in 160ms on the expo ease-out; the old one leaves in 80ms. The chip presses to 0.96.
- The menu grows from the chip in 100ms and closes in 75ms.
- Reduced motion keeps a 100ms opacity swap and drops the travel.

## Accessibility

- The visible string is hidden from screen readers and replaced by words: 38 degrees 53 minutes 51.7 seconds north; an MGRS reference is read character by character.
- The chip is a button named with the current and the next format; Arrow Up and Down step both ways. The menu variant is a radio group with the usual menu keys.
- A polite status region speaks the new format and value once after a switch. The input sets aria-invalid and links its message with aria-describedby.
