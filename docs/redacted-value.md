# Redacted Value

Masked sensitive value that reveals on request, reports each read and hides itself.

```bash
npx shadcn@latest add weareparagon/baseford-ui/redacted-value
```

Source: [components/ui/redacted-value.tsx](../components/ui/redacted-value.tsx)

## Usage

```tsx
import { RedactedValue, RedactedText } from "@/components/ui/redacted-value";

<RedactedValue
  label="national ID"
  masked="•••-••-4471"
  maskedLabel="ending in 4471"
  reasons={["Identity check", "Eligibility review"]}
  copyable
  // Fetched only when asked for, and logged every time.
  onReveal={(access) => api.readIdentifier(recordId, access)}
/>

<p>Statement taken from <RedactedText code="PRV" /> on 14 Nov.</p>
```

## Props

### RedactedValue

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What the value is, used in the control names: “Show national ID”. |
| `masked` (required) | `string` |  | What shows while hidden: a full mask or a partial. Match the value's length and the width never changes. |
| `maskedLabel` | `string` | `"hidden"` | How a screen reader hears the mask, e.g. “ending in 4471”. |
| `value` | `string` |  | The real value, if the client already holds it. Otherwise return it from onReveal. |
| `onReveal` | `(access: { purpose: "reveal" \| "copy"; reason?: string; at: string }) => string \| void \| Promise` |  | Fires on every reveal and copy, for the audit log. May return the value; a rejection reads as access denied. |
| `revealed` | `boolean` |  | Controlled state. Also defaultRevealed and onRevealedChange. |
| `hold` | `boolean` | `false` | Show only while the button, Space or Enter is held. |
| `timeout` | `number` | `15000` | Milliseconds before it hides itself. 0 leaves it until hidden by hand or by leaving the window. |
| `reasons` | `readonly string[]` |  | A reason must be picked from this list before the value is released or copied. |
| `reasonTitle` | `string` | `"Reason for access"` | Heading of the prompt. reasonNote sets the line beneath. |
| `copyable` | `boolean` | `false` | Adds a copy button. A separate permission: it copies without revealing. |
| `size` | `"sm" \| "md"` | `"md"` | 24px or 28px tall. |
| `container` | `HTMLElement \| null` |  | Portal container for the reason prompt. |

### RedactedText

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` |  | The passage. Not rendered while redacted. |
| `redacted` | `boolean` | `true` | Set false to release the text, marked with a dotted underline. |
| `length` | `number` | `10` | Bar width in characters. Not derived from the text, so the bar gives no length away. |
| `code` | `string` |  | A short basis code printed on the bar. |
| `label` | `string` | `"Redacted"` | What a screen reader hears in place of the bar. |

## Behavior

- While masked, only the mask is in the DOM; a fetched value is dropped from state the moment it hides.
- Hides on the timeout, on window blur and when the tab is hidden, so a value is not left up on an unattended screen.
- With reasons, the first reveal or copy opens a one-press list; the choice is passed to onReveal and reused for later copies and for press-and-hold.
- A rejected or empty onReveal shows a brief denied state and nothing else. Releasing a hold before the value arrives shows nothing.
- This is presentation: enforce access on the server and release the value only through onReveal.

## Motion

- A hairline under the revealed value drains linearly over the timeout, so the hide never comes as a surprise.
- The value swaps in place in a box sized in ch; the copy tick draws in 260ms. The reason list grows 4% from the control over 150ms.
- Reduced motion removes the draining line and the draw; the value still hides on time.

## Accessibility

- The mask is hidden from assistive tech and replaced by the label and maskedLabel; the revealed value is read as text.
- The reveal button is a toggle named for the value; in hold mode Space or Enter held down shows it and release hides it.
- Showing, hiding soon, denied and copied are announced in a polite status region. Up and Down move through the reasons, Escape closes and focus returns to the button that asked.
