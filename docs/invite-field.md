# Invite Field

Turns typed or pasted addresses into chips, flags bad ones, sends with a role.

```bash
npx shadcn@latest add weareparagon/baseford-ui/invite-field
```

Source: [components/ui/invite-field.tsx](../components/ui/invite-field.tsx)

## Usage

```tsx
import { InviteField } from "@/components/ui/invite-field";

<InviteField
  organizationDomain="readiness.example"
  defaultRole="editor"
  onInvite={(emails, role) => api.workspace.invite({ emails, role })}
/>
```

## Props

### InviteField

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string[]` |  | Controlled addresses shown as chips. |
| `defaultValue` | `string[]` | `[]` | Uncontrolled starting addresses. |
| `onValueChange` | `(emails: string[]) => void` |  | Called when chips are added, edited or removed. |
| `roles` | `InviteRole[]` | `defaultInviteRoles` | { value, label, description? } for the role picker. An empty array hides it. |
| `role` | `string` |  | Controlled role. |
| `defaultRole` | `string` | `first role` | Uncontrolled starting role. |
| `onRoleChange` | `(role: string) => void` |  | Called when a different role is picked. |
| `onInvite` | `(emails: string[], role: string) => void \| Promise<unknown>` |  | Send the invites. Omit to hide the button; a rejected promise keeps the chips and shows an error. |
| `organizationDomain` | `string` |  | Addresses outside it get a globe and a warning line, without being blocked. |
| `max` | `number` |  | Most addresses in one invite. Extra pasted addresses are dropped and announced. |
| `label` | `string` | `"Invite people"` | Visible label for the field. Pass an empty string when the context labels it. |
| `placeholder` | `string` | `"Emails, separated by commas"` | Shown while there are no chips. |
| `submitLabel` | `string` | `"Invite"` | The button’s verb. The count of valid addresses rolls beside it. |
| `disabled` | `boolean` | `false` | Dims the field and blocks input. |
| `portalContainer` | `HTMLElement \| null` |  | Where the role list portals to. |

### parseEmails

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `(text)` | `(text: string) => string[]` |  | The parser on its own: splits on commas, semicolons, spaces and newlines, reads Name <address> contact lists, trims brackets, lowercases domains and dedupes. |

## Behavior

- A comma, semicolon, space, Enter, Tab or blur turns the text into a chip. Pasting a list (even a contact list with names) adds every address at once.
- Invalid addresses stay as red chips with a warning icon; clicking one puts it back in the field to fix. Sending is blocked until they’re fixed or removed, and focus moves to the first one.
- Adding an address that’s already there doesn’t add a twin: the existing chip pulses and the duplicate is announced.
- Backspace in an empty field selects the last chip, a second Backspace removes it. The button counts only valid, unique addresses, including one still being typed.

## Motion

- Chips pop in from 0.85 with a 2px blur on the pop spring and leave the same way in 120ms; the rest slide into place with a layout animation instead of jumping.
- A duplicate pulses the existing chip to 1.08 and back in 320ms. The count on the button rolls (NumberFlow), and the button swaps to a spinner, then a drawn tick and “Sent”, at a fixed width.
- Reduced motion drops the pop, blur, pulse and layout slide, keeping 120ms fades.

## Accessibility

- A labeled text input with inputmode=email; chips are a list of buttons reached with ArrowLeft from the caret, moved between with arrows, removed with Backspace/Delete and edited with Enter.
- Each chip’s name includes its state (“not a valid email”, “outside your organization”); the hint line is linked with aria-describedby and adds, removals and duplicates are announced.
- The role picker is a Base UI select with descriptions for each role.
