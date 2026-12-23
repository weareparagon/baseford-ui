# Scoped Search

A search field where from: and in: become tokens with value suggestions.

```bash
npx shadcn@latest add weareparagon/baseford-ui/scoped-search
```

Source: [components/ui/scoped-search.tsx](../components/ui/scoped-search.tsx)

## Usage

```tsx
import { ScopedSearch, type SearchScope } from "@/components/ui/scoped-search";

const scopes: SearchScope[] = [
  { key: "in", label: "Channel", placeholder: "a channel", values: opsChannels.map((c) => ({ value: c.id, label: "#" + c.name })) },
  { key: "from", label: "Operator", placeholder: "a name", values: operators.map((p) => ({ value: p.id, label: p.name })) },
  { key: "before", label: "Date", placeholder: "a date", freeform: true, values: [] },
];

<ScopedSearch scopes={scopes} placeholder="Search messages" onSubmit={({ tokens, text }) => search(text, tokens)} />
```

## Props

### ScopedSearch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `scopes` (required) | `SearchScope[]` |  | { key, label, values, description?, icon?, freeform?, placeholder? }. values can be a function of the typed query. |
| `value` | `ScopedQuery` |  | { tokens: { scope, value, label }[], text }, controlled. |
| `defaultValue` | `ScopedQuery` | `{ tokens: [], text: "" }` | The query, uncontrolled. |
| `onValueChange` | `(query: ScopedQuery) => void` |  | Called as tokens are added, edited or removed and as the free text changes. |
| `onSubmit` | `(query: ScopedQuery) => void` |  | Enter with no suggestion in play. |
| `placeholder` | `string` | `"Search"` | Shown while the field is empty. |
| `aria-label` | `string` | `"Search"` | Name of the input. |
| `container` | `HTMLElement \| null` |  | Portal target for the suggestions. Defaults to document.body. |
| `className` | `string` |  | Classes for the field. |

## Behavior

- Typing a known key and its colon turns it into a chip on the same keystroke; words typed before it wait beside the chip and return to the input once a value is picked.
- Backspace at the start of the input unwinds one level: a finished token reopens with its value in the input, and an empty scope turns back into plain text without the colon.
- Enter mid-scope takes the best suggestion; Space after an exact value finishes it; Tab completes a half-typed key. With free text, Enter always searches.
- Freeform scopes accept anything typed (dates, ids) and offer “Use …” as the last suggestion. Suggestions are ranked and accent-blind, so “ma” finds Tomás.

## Motion

- Chips pop in on the pop spring from 0.9 with a 2px blur that clears on a 180ms tween, and leave in 120ms.
- A scope chip keeps its identity as it becomes a token, so committing and editing reshape one chip instead of swapping two; neighbors and the caret slide on the snappy spring.
- The suggestions grow from the field in 160ms and close in 100ms. Reduced motion keeps short fades only.

## Accessibility

- Built on the Base UI autocomplete: the input is a combobox, arrows move through suggestions and Escape closes them, then cancels a half-built scope.
- The input is described by a hint listing the scopes and the Backspace behavior, and a polite live region announces tokens added, edited and removed.
- Chips sit in a labeled list; their buttons stay out of the tab order because Backspace edits them from the keyboard.
