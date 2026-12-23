# Highlight Match

Marks what matched in search results, accent-blind, with fuzzy mode and snippets.

```bash
npx shadcn@latest add weareparagon/baseford-ui/highlight-match
```

Source: [components/ui/highlight-match.tsx](../components/ui/highlight-match.tsx)

## Usage

```tsx
import { HighlightMatch, findMatches } from "@/components/ui/highlight-match";

<HighlightMatch text="Łódź depot handover notes" query="lodz" />

// Filter and rank with the same matcher, then show a snippet around the hit.
const hits = docs
  .map((doc) => ({ doc, match: findMatches(doc.title, query, "fuzzy") }))
  .filter((r) => r.match)
  .sort((a, b) => b.match!.score - a.match!.score);

<HighlightMatch text={doc.body} query={query} excerpt={84} className="line-clamp-1" />
```

## Props

### HighlightMatch

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` (required) | `string` |  | The text to render. |
| `query` (required) | `string \| string[]` |  | What to mark. An array marks several queries at once. |
| `mode` | `"words" \| "substring" \| "fuzzy"` | `"words"` | Every word in any order, the query as typed, or its letters in order with gaps. |
| `ranges` | `readonly [number, number][]` |  | Precomputed ranges from findMatches, so a list doesn't match twice. Overrides query. |
| `variant` | `"fill" \| "text"` | `"fill"` | A soft wash behind the match, or full contrast and medium weight on it. |
| `excerpt` | `number` |  | Show a snippet of about this many characters around the first match, with ellipses. |
| `markClassName` | `string` |  | Extra classes for each mark. |

### findMatches

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` (required) | `string` |  | The text to search. Returns { ranges, score } or null. |
| `query` (required) | `string` |  | Case, accent and ligature insensitive: “strasse” finds “Straße”. |
| `mode` | `MatchMode` | `"words"` | Strict: in words mode every word must appear. score is higher for better matches within one mode. |

### fold

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` (required) | `string` |  | The normalized form used for matching: lowercase, no accents, ß → ss, ł → l. |

## Behavior

- Matching runs on a folded copy of the text with a map back to the original, so a hit on “lodz” is drawn exactly over “Łódź”, and decomposed accents are never split.
- Fuzzy mode picks the best alignment, not the first: consecutive letters and word starts win, so “ovrem” marks “overdue reminders” rather than scattered letters.
- Rendering is forgiving where findMatches is strict: a snippet marks every query word it contains even if the row matched on its title.
- With excerpt, the window opens a few words before the first match and snaps to word boundaries, so the hit survives a one-line clamp.

## Motion

- A new match washes in from transparent over 150ms using @starting-style, no JavaScript.
- Marks are keyed by where they start, so a match that grows as you type widens in place instead of flashing on every keystroke.
- Reduced motion removes the transition; the mark is simply there.

## Accessibility

- Uses the native mark element, which assistive tech can expose as highlighted text.
- Snippet ellipses are aria-hidden so they aren’t read as punctuation.
- The fill variant keeps matched text at full foreground contrast in both themes.
