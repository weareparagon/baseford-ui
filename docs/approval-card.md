# Approval Card

An inline permission request that answers to Enter and Escape, then folds to one line.

```bash
npx shadcn@latest add weareparagon/baseford-ui/approval-card
```

Source: [components/ui/approval-card.tsx](../components/ui/approval-card.tsx)

## Usage

```tsx
import { ApprovalCard } from "@/components/ui/approval-card";

<ApprovalCard
  title="Raise CRAH fan speed"
  description="on CRAH-02, CRAH-04"
  risk="medium"
  riskReason="Changes live cooling in Hall 2. Reverts after 60 min."
  summary="set fan_speed 90% on CRAH-02, CRAH-04"
  alwaysLabel="Always allow for this incident"
  timeout={60_000}
  onDecisionChange={(d) => agent.respond(request.id, d)}
>
  <pre>bms set crah-02,crah-04 fan_speed=90 --revert 60m</pre>
</ApprovalCard>
```

## Props

### ApprovalCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | What the agent wants to do, as a verb phrase. |
| `description` | `ReactNode` |  | The exact target on one line: the environment, the recipient. |
| `children` | `ReactNode` |  | The specifics: the command, the diff, the amount. |
| `risk` | `"low" \| "medium" \| "high"` | `"medium"` | Colors the badge and icon. High risk drops the Enter shortcut and the always-allow option. |
| `riskReason` | `ReactNode` |  | Why it carries that risk, in one sentence. |
| `summary` | `ReactNode` |  | Text for the decided line. Defaults to the title. |
| `alwaysLabel` | `string` |  | Adds a standing-permission button with this label. Never shown for high risk. |
| `decision` | `"pending" \| "allowed" \| "always" \| "denied" \| "expired"` |  | Controlled decision. |
| `defaultDecision` | `ApprovalDecision` | `"pending"` | Uncontrolled initial decision; pass a decided value to render history. |
| `onDecisionChange` | `(decision: ApprovalDecision) => void` |  | Called once, with the answer or with expired when the timer runs out. |
| `timeout` | `number` |  | Milliseconds before it denies on its own. Paused while a mouse rests on the card. |
| `autoFocus` | `boolean` | `true` | Moves focus to the card when it appears, so Enter and Escape answer it. |

## Behavior

- Running out of time denies, never allows. The countdown pauses while a mouse rests on the card, so reading the details never costs the answer.
- High-risk requests never offer “Always allow”, and Enter doesn't allow them: that answer takes a deliberate press.
- Once answered, the card folds to one line (Allowed, Always allowed, Denied, Timed out) that stays in the conversation as the record.
- In columns under 26rem, Deny and Allow share the first row at equal width and the standing permission moves beneath them.

## Motion

- The fold animates the card's measured height over 320ms on the in-out quart, while the request lifts 6px and fades (160ms) and the line rises in 80ms behind it.
- The outcome glyph pops in on the pop spring and draws its tick, cross or clock hand in 320ms.
- The divider above the buttons doubles as the timer, draining linearly one second at a time.
- Reduced motion swaps the height and travel for a plain crossfade and draws nothing.

## Accessibility

- A section labeled by its title while pending and by the decided line afterwards.
- Focus moves to the card when it appears (preventScroll), Enter allows and Escape denies; after answering, focus moves to the decided line instead of falling to the page.
- A polite status region announces the decision. Risk is a word in the badge, not only a color.
