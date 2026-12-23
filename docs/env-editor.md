# Env Editor

Environment variable rows with masked values, paste-a-.env import and duplicate warnings.

```bash
npx shadcn@latest add weareparagon/baseford-ui/env-editor
```

Source: [components/ui/env-editor.tsx](../components/ui/env-editor.tsx)

## Usage

```tsx
import { EnvEditor, type EnvVar } from "@/components/ui/env-editor";

const [vars, setVars] = useState<EnvVar[]>(gateway.env);

<EnvEditor title="Cell 1 gateway" value={vars} onValueChange={setVars} />
<Button disabled={!dirty} onClick={() => save(vars)}>Save changes</Button>
```

## Props

### EnvEditor

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `EnvVar[]` |  | The rows (controlled): { id, key, value }. Ids must be stable; make new ones with createEnvVar. |
| `defaultValue` | `EnvVar[]` | `[]` | Rows to start with (uncontrolled). |
| `onValueChange` | `(rows: EnvVar[]) => void` |  | Called on every edit, add, remove and paste. |
| `title` | `string` | `"Environment variables"` | Heading, usually the environment's name. Also names the list. |
| `readOnly` | `boolean` | `false` | Values can be revealed and copied, not edited; add and remove are hidden. |
| `disabled` | `boolean` | `false` | Everything dims and ignores input, e.g. while saving. |

### parseEnv / toEnv / createEnvVar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `parseEnv(text)` | `{ key, value }[]` |  | Reads a .env: skips blanks and comments, drops export, unquotes, strips trailing # comments. |
| `toEnv(rows)` | `string` |  | Writes rows back out, quoting values with spaces, quotes, # or =. |
| `createEnvVar(key?, value?)` | `EnvVar` |  | A new row with a unique id. Call it in handlers, not during render. |

## Behavior

- Pasting text with a newline or = into any key field imports it: the first line fills that row if it's empty, existing keys get their new value in place, and the rest are appended. A line under the rows says how many were added and updated.
- Duplicate keys are flagged on both rows: the earlier one is struck through as overridden, the later one says it wins, matching how .env loaders resolve them.
- Hidden values show a fixed-length mask at rest so they don't reveal their length; the real field appears when you focus it to edit.
- Keys turn spaces into underscores as you type and are checked on blur. Enter in a value adds a row below; Backspace in an empty row removes it and returns to the row above.

## Motion

- Rows grow in from zero height over 240ms on the expo ease-out and collapse out in 160ms. Pasted rows cascade 30ms apart (capped at eight) and hold a soft wash that fades over 700ms.
- Reveal, reveal-all and copy icons swap on the pop spring with a 2px blur. The paste summary slides 4px into the footer.
- Reduced motion replaces height and cascade with 200ms fades and swaps icons with a crossfade.

## Accessibility

- Every field is labeled by its key (Value of DATABASE_URL); reveal buttons are toggle buttons with aria-pressed and name the key they reveal.
- Invalid and duplicate keys set aria-invalid and point aria-describedby at the message, which uses an icon and words, not color alone.
- Focus is never dropped: adding focuses the new key, removing moves to a neighbor or to Add variable. The paste summary is announced politely.
