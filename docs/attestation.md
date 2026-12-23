# Attestation

Formal sign-off with required statements, typed name and a list of what is missing.

```bash
npx shadcn@latest add weareparagon/baseford-ui/attestation
```

Source: [components/ui/attestation.tsx](../components/ui/attestation.tsx)

## Usage

```tsx
import { Attestation } from "@/components/ui/attestation";

<Attestation
  title="Release to service"
  statement="I certify that the work recorded on this order was carried out to the approved data."
  items={[
    { id: "torque", label: "Torque values were checked and witnessed" },
    { id: "tools", label: "All tools are accounted for" },
  ]}
  signer={{ name: user.fullName, id: user.certificate }}
  pinLength={4}
  onSign={(record, { pin }) => api.release(orderId, record, pin)}
/>
```

## Props

### Attestation

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | What is being attested. Also the first line of the signed record. |
| `statement` (required) | `ReactNode` |  | The statement text, in the organization's own wording. |
| `signer` (required) | `{ name: string; id?: string; initials?: string }` |  | The signed-in person. The typed text must match the name (or initials); name and id are what gets recorded. |
| `items` | `{ id: string; label: ReactNode; summary?: string }[]` | `[]` | Statements that must each be checked. summary is the short form used in the still-needed list. |
| `match` | `"name" \| "initials"` | `"name"` | Sign by typing the full name or the initials. Case and extra spaces are ignored. |
| `pinLength` | `number` | `0` | Adds a numeric PIN field of this length. The PIN goes to onSign, never into the record. |
| `factor` | `ReactNode` |  | A custom second factor in place of the PIN. Pair it with factorSatisfied; factorLabel names it. |
| `factorSatisfied` | `boolean` |  | Whether the custom factor is done. False adds it to the still-needed list. |
| `onSign` | `(record: AttestationRecord, proof: { pin?: string }) => void \| Promise` |  | Receives { signedBy, signerId, signedAt, items, method }. A promise shows progress; a rejection keeps the form and shows the message. |
| `record` | `AttestationRecord \| null` |  | The signed record. Controlled; defaultRecord and onRecordChange for the rest. With a record it renders the compact signed line. |
| `signLabel` | `string` | `"Sign and submit"` | The action. pendingLabel is shown while onSign runs. |
| `errorMessage` | `(error: unknown) => string` |  | Turns a rejection into the message above the action. |

### useAttestation

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` (required) | `AttestationItem[]` |  | The required statements. Returns { checked, toggle, typed, setTyped, pin, setPin, expected, matches, missing, complete, reset, buildRecord }. |
| `signer` (required) | `AttestationSigner` |  | Who must be matched. |
| `match` | `"name" \| "initials"` | `"name"` | What the typed text is compared with. |
| `pinLength` | `number` | `0` | Required PIN digits. |
| `factorSatisfied` | `boolean` |  | State of a custom second factor. |

## Behavior

- The action is never silently disabled: under the form is the exact list of what is still missing, and each entry moves focus to the field that closes it. Pressing the locked action goes to the first one.
- The typed name is compared without regard to case or repeated spaces. A mismatch is only called out once enough has been typed to be a real attempt.
- The identity and the UTC minute are shown as they will be recorded before signing; the actual timestamp is taken at the press.
- If onSign rejects, nothing is treated as signed: the form keeps everything entered and shows the reason.
- The typed name and PIN are cleared from state once signed. Verify identity and the PIN on the server; this is the ceremony, not the control.

## Motion

- On success the form folds to nothing over 220ms on the in-out curve and the signed line fades in with a tick that draws in 340ms.
- Checkbox ticks draw in 220ms and the box squashes to 0.86 on press; a matching name draws a tick inside the field.
- Reduced motion swaps the form for the record with a fade and shows every tick complete.

## Accessibility

- A form with a Base UI checkbox per statement, a labelled name field with its hint, and a labelled PIN field.
- The action uses aria-disabled so it stays reachable, and is described by the still-needed list.
- The signed record is a status region with a machine-readable time; a failed signing is an alert.
