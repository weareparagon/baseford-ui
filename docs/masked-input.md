# Masked Input

Formats cards, phones, dates and money as you type, caret held in place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/masked-input
```

Source: [components/ui/masked-input.tsx](../components/ui/masked-input.tsx)

## Usage

```tsx
import { MaskedInput } from "@/components/ui/masked-input";

<MaskedInput mask="date" label="Needed by" onValueChange={(_, { iso }) => setNeededBy(iso)} />
<MaskedInput mask="currency" currency="USD" label="Unit cost" />
<MaskedInput mask="phone" label="Supplier AOG desk" />

// Your own pattern: # digit, A letter, * either.
<MaskedInput mask="####-##-###-####" label="Stock number" />
```

## Props

### MaskedInput

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `mask` (required) | `"card" \| "phone" \| "date" \| "currency" \| string` |  | A preset, or a pattern where # is a digit, A a letter, * either, and anything else is typed for you. |
| `value` | `string` |  | Controlled raw value: digits for card, phone and date; a plain decimal like 1284.5 for currency. |
| `defaultValue` | `string` | `""` | Uncontrolled raw starting value. |
| `onValueChange` | `(raw: string, details: MaskDetails) => void` |  | details has formatted, complete, valid, plus brand for cards and iso (YYYY-MM-DD) for dates. |
| `label` | `ReactNode` |  | Visible label, linked to the input. |
| `description` | `ReactNode` |  | One line under the field; an error takes its place. |
| `error` | `ReactNode` |  | An error from outside. Cards and dates also check themselves on blur. |
| `ghost` | `string` |  | Faint template for a custom pattern. Defaults to the pattern with slots drawn as 0. |
| `currency` | `string` | `"USD"` | ISO 4217 code for the currency preset. |
| `locale` | `string` | `"en-US"` | Grouping, decimal mark, symbol position and month names. Fixed by default so server and client render the same. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 28, 32 or 36px tall. |

### applyMask / unmask

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `applyMask(raw, pattern, trailing?)` | `string` |  | Lays raw characters into a pattern; trailing types the next separator once a group is full. |
| `unmask(text, pattern)` | `string` |  | Pulls the accepted characters back out of formatted text. |
| `cardBrand(digits) / luhn(digits)` | `CardBrand / boolean` |  | The card helpers the preset uses, exported for your own checks. |

## Behavior

- The caret is placed by counting the real characters before it, so inserting in the middle, deleting or pasting never throws it to the end, even as separators and currency grouping shift.
- Backspace next to a separator deletes the digit on its far side, rather than the separator snapping back and trapping you. Leaving the field drops a dangling separator.
- Dates fix the obvious: a 4 typed as the month becomes 04/. An impossible date says exactly why on blur (April 2026 has 30 days). Cards switch to the 4-6-5 grouping for Amex and check Luhn on blur.
- What's left of the template sits behind the text in the faintest tone, so the format is visible without a placeholder that vanishes on the first keystroke.

## Motion

- The typing itself doesn't animate: it's done a hundred times a minute. The ghost template simply shortens as you fill it.
- The card brand or the date's weekday slides in 4px with a 2px blur over 200ms, and a tick draws in 300ms on the expo ease-out once the value is complete and valid.
- Reduced motion keeps 120ms fades and shows the tick without drawing it.

## Accessibility

- A plain text input with the right inputmode (numeric, tel, decimal) and autocomplete (cc-number, tel-national, transaction-amount) so phones and managers fill it.
- Label, description and errors are wired by Field; the ghost, symbol and brand are aria-hidden so they aren't read as part of the value.
- A polite live region reads the full date (Friday, September 18, 2026) or confirms a complete card number.
