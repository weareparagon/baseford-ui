# Classification Banner

Marking bars for the top and bottom of a screen, with inline portion marks.

```bash
npx shadcn@latest add weareparagon/baseford-ui/classification-banner
```

Source: [components/ui/classification-banner.tsx](../components/ui/classification-banner.tsx)

## Usage

```tsx
import { ClassificationFrame, PortionMark } from "@/components/ui/classification-banner";

// Your organization's scheme, lowest sensitivity first.
const levels = {
  public: { label: "Public", mark: "P", tone: "success", treatment: "tint" },
  sensitive: { label: "Sensitive", mark: "S", tone: "warning", treatment: "solid" },
} as const;

<ClassificationFrame level="sensitive" caveats={["Privacy"]} levels={levels} placement="sticky">
  <p><PortionMark level="sensitive" /> Applicant income was verified on 14 Nov.</p>
</ClassificationFrame>
```

## Props

### ClassificationBanner

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` (required) | `string` |  | A key of the levels map. The product supplies it from the data on screen; the bar never infers one. |
| `caveats` | `readonly string[]` |  | Caveats and dissemination controls, appended after the level with the separator. |
| `levels` | `ClassificationLevels` | `defaultLevels` | The marking scheme: key to { label, mark, tone, treatment }, lowest first. Inherited from a ClassificationFrame. |
| `position` | `"top" \| "bottom"` | `"top"` | Which edge the bar is on: border side, landmark name and sticky edge. |
| `placement` | `"static" \| "sticky" \| "fixed"` | `"static"` | In flow, stuck to the edge of its scroll container, or pinned to the viewport. |
| `separator` | `string` | `"//"` | Drawn between the level and each caveat. Read out as a comma. |
| `label` | `string` |  | Landmark name. Defaults to “Classification marking”, with “end of page” for the bottom bar. |
| `changeAnnouncement` | `(marking: string) => string` |  | Text announced assertively when the marking changes after mount. |

### ClassificationFrame

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` (required) | `string` |  | Shown on both bars. |
| `caveats` | `readonly string[]` |  | Shown on both bars. |
| `levels` | `ClassificationLevels` |  | The scheme for both bars and every PortionMark inside. |
| `placement` | `"static" \| "sticky" \| "fixed"` | `"static"` | Passed to both bars. |
| `contentClassName` | `string` |  | Class for the element wrapping the children between the bars. |

### PortionMark

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `level` (required) | `string` |  | A key of the levels map. Renders its short mark. |
| `caveats` | `readonly string[]` |  | Short caveats inside the brackets, e.g. (C//PRV). |
| `variant` | `"text" \| "chip"` | `"text"` | Bracketed text in a sentence, or a bordered tag for a field or table cell. |
| `levels` | `ClassificationLevels` |  | Overrides the inherited scheme. |
| `separator` | `string` | `"//"` | Joins the mark and its caveats. |

### highestLevel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `keys` (required) | `readonly string[]` |  | The levels of everything on screen. Returns the most sensitive by the order of the map; unknown keys are ignored. |
| `levels` | `ClassificationLevels` | `defaultLevels` | The scheme whose key order is the ranking. |

## Behavior

- The default five tiers are generic placeholders, not any organization's official scheme. Pass your own labels, marks, tones and treatments through levels.
- Tiers differ by words and by treatment (tinted, solid, solid with hatched ends) as well as tone, so the level survives greyscale printing and color blindness.
- A level key the map does not know is shown as written, hatched and flagged with data-unknown, instead of being guessed at or hidden.
- The bar is 22px, has no close button and no dismissed state. In a narrow container the text tightens before it is ever cut, and the full marking stays in the title.
- In print the bars keep their fill and repeat at the top and bottom of every sheet.

## Motion

- Holds still. When the level or caveats change after mount, a wash of the bar's own ink holds for 160ms and fades over 640ms, once; it never plays on first paint.
- Opacity only, no movement. Reduced motion shortens the fade to 300ms.

## Accessibility

- Each bar is a region landmark with its own name; the level and caveats are its text, with separators read as commas.
- A change is announced assertively from the top bar only, so a frame does not say it twice.
- PortionMark shows the short mark and reads the full level name; nothing depends on color.
