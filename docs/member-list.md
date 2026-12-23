# Member List

Team members and invites with rolling roles, confirmed removal and highlighted search.

```bash
npx shadcn@latest add weareparagon/baseford-ui/member-list
```

Source: [components/ui/member-list.tsx](../components/ui/member-list.tsx)

## Usage

```tsx
import { MemberList } from "@/components/ui/member-list";

<MemberList
  members={members}
  onMembersChange={setMembers}
  currentUserId={me.id}
  workspaceName="Lathework Cell 1"
  onRoleChange={(member, role) => api.setRole(member.id, role)}
  onRemove={(member) => api.removeMember(member.id)}
  onResend={(invite) => api.resendInvite(invite.id)}
  onRevoke={(invite) => api.revokeInvite(invite.id)}
  toolbar={<Button onClick={openInvite}>Invite</Button>}
/>
```

## Props

### MemberList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `members` | `Member[]` |  | Everyone in the workspace. Rows with pending: true are listed under Pending invites. |
| `defaultMembers` | `Member[]` | `[]` | Starting list when uncontrolled. |
| `onMembersChange` | `(members: Member[]) => void` |  | Called after a role change, removal or revoke with the new list. |
| `roles` | `MemberRole[]` | `Owner, Admin, Member, Guest` | Choices in the role select, each with an optional one-line description. |
| `currentUserId` | `string` |  | Marks that row “(you)” and keeps it from being changed or removed here. |
| `workspaceName` | `string` |  | Named in the remove confirmation: “They lose access to Lathework Cell 1 right away.” |
| `canManage` | `boolean` | `true` | False shows roles as text and hides every action. |
| `onRoleChange` | `(member, role) => void \| Promise` |  | Saves a role. The label changes at once and rolls back with an inline error if this rejects. |
| `onRemove` | `(member) => void \| Promise` |  | Runs from the confirmation, which stays open and busy until it settles and shows the error if it rejects. |
| `onResend` | `(invite) => void \| Promise` |  | Shows Resend on invite rows: Sending…, then Sent with a drawn tick that holds for 30 seconds. |
| `onRevoke` | `(invite) => void \| Promise` |  | Shows Revoke on invite rows. The row folds away when it resolves. |
| `toolbar` | `ReactNode` |  | Actions beside the search field, like an Invite button. |
| `searchPlaceholder` | `string` | `"Search by name or email"` | Placeholder for the search field. |
| `portalContainer` | `HTMLElement \| null` |  | Where role menus and confirmations portal to. |

## Behavior

- The last owner, and you, show the role as text: nobody can demote the only owner or lock themselves out from this list.
- Search matches names and emails, highlights the matched part, and says “No one matches” with Clear search when nothing does. Escape clears it.
- After a removal, focus moves to the next row's role (or the previous, or the search) so the keyboard never falls to the top of the page.
- Saves that finish late apply to the list as it is then, so a removal during a slow role save isn't undone by the rollback.
- Role labels share one grid cell and resend labels reserve their longest width, so nothing in a row moves as states change.

## Motion

- A removed row folds its height shut in 240ms on the in-out curve after a 120ms fade; the rows below close the gap instead of jumping. Filtering is instant.
- New invites grow in over 260ms and start lit at 5% foreground, cooling over a second so you can see who you just added. Section counts roll with NumberFlow.
- Role labels roll 8px with a 2px blur in 200ms; the confirmation grows from the × at 160ms and leaves in 100ms.
- Reduced motion keeps short fades and drops height, travel, blur and the tick draw.

## Accessibility

- Each section is a labeled list. Role selects are Base UI selects named “Role for J. Lindqvist: Shift lead”; the × is named “Remove J. Lindqvist”.
- The confirmation is a Base UI popover titled with the person's name; focus lands on Cancel, Escape closes it and returns focus to the ×.
- Role changes, removals, failures and search result counts are announced in a polite live region; a failed role change is also linked to its select.
