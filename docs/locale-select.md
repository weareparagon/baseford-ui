# Locale Select

Searchable language and region picker that previews dates and numbers before you choose.

```bash
npx shadcn@latest add weareparagon/baseford-ui/locale-select
```

Source: [components/ui/locale-select.tsx](../components/ui/locale-select.tsx)

## Usage

```tsx
import { LocalePreview, LocaleSelect } from "@/components/ui/locale-select";

const [locale, setLocale] = useState(user.locale);

<LocaleSelect value={locale} onValueChange={(code) => { setLocale(code); api.me.patch({ locale: code }); }} />
<LocalePreview locale={locale} />
```

## Props

### LocaleSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string` |  | Controlled BCP 47 code, like pt-BR. |
| `defaultValue` | `string` |  | Uncontrolled initial code. Falls back to the device's best match. |
| `onValueChange` | `(code: string) => void` |  | Called with the chosen code. |
| `locales` | `{ code: string; currency: string }[]` | `COMMON_LOCALES` | What to offer. The currency drives the currency sample. |
| `displayLocale` | `string` | `"en"` | Language of the secondary names: your interface's. |
| `hidePreview` | `boolean` | `false` | Hides the format preview in the list's footer. |
| `disabled` | `boolean` | `false` | Ignores input. |
| `name` | `string` |  | Submits the code with a form. |
| `aria-labelledby` | `string` |  | Id of a visible label. Otherwise aria-label, default “Language and region”. |
| `container` | `HTMLElement \| ref` |  | Portal target for the list. |

### LocalePreview

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `locale` (required) | `string \| { code: string; currency: string }` |  | The locale to show. Values roll over when it changes. |
| `locales` | `LocaleOption[]` | `COMMON_LOCALES` | Where a code's currency is looked up. |

### describeLocale / formatSamples

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `describeLocale` | `(option, displayLocale?) => { native, english, … }` |  | A locale's name in its own language and in yours. |
| `formatSamples` | `(option, date?) => { date, short, time, number, currency }` |  | The formatted samples, for your own preview. |

## Behavior

- Every locale is named in its own language, with your language beside it, so the person who reads it can always find it. Names come from Intl, not a hand-kept table.
- Search ignores accents and matches native names, English names and codes; word-start matches rank first. The current and device locales lead the list under Suggested.
- The footer previews dates and numbers for the highlighted row, so formats can be compared with the arrow keys before anything is committed.
- Samples use a fixed moment in UTC, so the server and browser render the same text. Right-to-left names are bidi-isolated and stay left-aligned in the column.

## Motion

- The popup grows from the trigger, 150ms on the expo ease-out, and fades out in 100ms. One highlight glides between rows on the follow spring and jumps for arrow keys.
- The trigger's label slides 8px in the direction of change with a 2px blur, 220ms. LocalePreview's values rise 6px and settle, 20ms apart.
- The footer preview swaps instantly because it moves with the arrow keys. Reduced motion keeps only short fades.

## Accessibility

- A Base UI combobox with the search inside the popup: arrows move, Enter chooses, Escape closes and returns focus to the trigger.
- Each native name carries its lang attribute, so screen readers pronounce it in its own language.
- The footer preview is hidden from assistive tech; LocalePreview is a real description list.
