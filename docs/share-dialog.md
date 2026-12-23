# Share Dialog

Invite by email, manage who has access and set link access in one place.

```bash
npx shadcn@latest add weareparagon/baseford-ui/share-dialog
```

Source: [components/ui/share-dialog.tsx](../components/ui/share-dialog.tsx)

## Usage

```tsx
import { ShareDialog } from "@/components/ui/share-dialog";

<ShareDialog
  trigger={<Button>Share</Button>}
  title={`Share “${file.name}”`}
  link={file.shareUrl}
  currentUserId={me.id}
  organizationName="Readiness"
  organizationDomain="readiness.example"
  defaultPeople={file.collaborators}
  defaultAccess={{ scope: "restricted", role: "viewer" }}
  onInvite={(emails, role) => api.files.share(file.id, { emails, role })}
  onPeopleChange={(people) => api.files.setCollaborators(file.id, people)}
  onAccessChange={(access) => api.files.setLinkAccess(file.id, access)}
/>
```

## Props

### ShareDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` (required) | `ReactNode` |  | Name the thing being shared: “Share q3-forecast.xlsx”. |
| `trigger` | `ReactElement` |  | The button that opens it, rendered as the dialog trigger so focus returns to it. |
| `description` | `ReactNode` |  | Optional line under the title. |
| `open` | `boolean` |  | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Start open. |
| `onOpenChange` | `(open: boolean, details) => void` |  | Called when it opens or closes. |
| `modal` | `boolean \| "trap-focus"` | `true` | Trap focus and lock scroll while open. |
| `initialFocus` | `boolean \| RefObject \| (type) => …` |  | Where focus lands on open. Defaults to the invite field. |
| `container` | `HTMLElement \| null` |  | Render inside this element instead of the body; the backdrop covers only it. |
| `…SharePanel props` | `SharePanelProps` |  | Everything below is passed through to the panel. |

### SharePanel

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `link` (required) | `string` |  | The link that general access applies to; Copy link copies it. |
| `people` | `SharePerson[]` |  | Controlled list: { id, email, name?, avatarUrl?, role, owner?, pending? }. |
| `defaultPeople` | `SharePerson[]` | `[]` | Uncontrolled starting list. |
| `onPeopleChange` | `(people: SharePerson[]) => void` |  | Invites, role changes and removals. |
| `access` | `{ scope: "restricted" \| "organization" \| "anyone"; role: string }` |  | Controlled general access. |
| `defaultAccess` | `ShareAccess` | `{ scope: "restricted", role: "viewer" }` | Uncontrolled starting access. |
| `onAccessChange` | `(access: ShareAccess) => void` |  | Called when the scope or the link role changes. |
| `roles` | `InviteRole[]` | `Can view / comment / edit` | Roles offered for people and for the link. |
| `currentUserId` | `string` |  | Marks that person’s row “(you)”. |
| `organizationName` | `string` |  | Adds “Anyone at {name}” as a scope. |
| `organizationDomain` | `string` |  | Marks invitees outside the domain. |
| `onInvite` | `(emails: string[], role: string) => void \| Promise<unknown>` |  | Send invites; once it resolves the new people appear as pending. |
| `onResend` | `(person: SharePerson) => void \| Promise<unknown>` |  | Adds Resend to pending rows. |
| `footer` | `ReactNode` |  | Actions across from Copy link. The dialog puts Done here. |
| `portalContainer` | `HTMLElement \| null` |  | Portal target for the role menus and lists. |

## Behavior

- New people land under the owner as pending rows, lit for a moment so you can see who you just added; inviting someone who already has access updates their role instead of adding a twin.
- Owners are shown but can’t be changed here. Every other row has a role menu with Remove access (Cancel invite for pending ones).
- General access explains itself in words under the choice (“Anyone at Lathework with the link can view”), and the link role only appears when the link opens for more than the listed people.
- Long lists scroll inside the dialog with soft edges; pending addresses wrap instead of truncating, since the address is the only name they have.

## Motion

- The dialog fades, rises 6px and grows from 0.97 in 260ms on the expo curve and leaves in 160ms; on phones it sits at the bottom and rises further.
- Rows open and close their height over 240ms (in-out quart). Role labels slide 8px with a 2px blur when changed, and the access icon swaps lock, team and globe on the pop spring with a small turn.
- The people count rolls; the link-role select slides in from 8px when it becomes relevant. Reduced motion keeps fades only.

## Accessibility

- A Base UI dialog: focus moves to the invite field, is trapped while open and returns to the trigger; Escape closes it.
- Each role menu is named for its person (“Access for Mara Okafor: Can edit”) and uses radio items; the scope and link role are labeled selects.
- Sections are labeled by their headings. Invites, role changes, removals and scope changes are announced politely.
