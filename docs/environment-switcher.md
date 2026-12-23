# Environment Switcher

Names the operating context by color and shape, and confirms before entering a guarded one.

```bash
npx shadcn@latest add weareparagon/baseford-ui/environment-switcher
```

Source: [components/ui/environment-switcher.tsx](../components/ui/environment-switcher.tsx)

## Usage

```tsx
import { EnvironmentSwitcher, EnvironmentStrip } from "@/components/ui/environment-switcher";

const environments = [
  { id: "production", name: "Production", description: "Live records. Sign-offs are final.", tone: "danger", guarded: true },
  { id: "training", name: "Training", description: "Practice data, reset nightly.", tone: "info" },
  { id: "staging", name: "Staging", description: "Release under acceptance test.", tone: "warning" },
];

function Header() {
  const [env, setEnv] = useState("training");
  const current = environments.find((e) => e.id === env)!;
  return (
    <>
      <header>
        <EnvironmentSwitcher environments={environments} value={env} onValueChange={setEnv} />
      </header>
      <EnvironmentStrip environment={current} open={env !== "production"} />
    </>
  );
}
```

## Props

### EnvironmentSwitcher

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `environments` (required) | `Environment[]` |  | { id, name, description?, tone?, guarded?, disabled? }. Order sets the 1–9 shortcuts. |
| `value` | `string` |  | The current environment id, with onValueChange. Or defaultValue (the first by default). |
| `onValueChange` | `(id: string, environment: Environment) => void \| Promise<unknown>` |  | Called once a switch is committed. A promise shows it pending; a rejection restores the previous context. |
| `shortcut` | `"alt" \| "ctrl" \| "mod" \| false` | `"alt"` | Modifier for the 1–9 shortcuts. A shortcut to a guarded context opens its confirmation instead of switching. |
| `label` | `string` | `"Environment"` | What is being switched: "Environment", "Enclave", "Site". Heads the menu and names the trigger. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `container` | `HTMLElement \| RefObject` |  | Where the menu is portaled. |
| `disabled` | `boolean` | `false` | Locks the context and turns the shortcuts off. |

### Environment

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `"danger" \| "warning" \| "info" \| "success" \| "neutral"` | `"neutral"` | Sets color and shape together: square, triangle, diamond, circle, ring. |
| `guarded` | `boolean \| string` | `false` | Ask before switching here. A string replaces the default explanation. |
| `description` | `string` |  | One line under the name in the menu, and the strip's default message. |

### EnvironmentStrip

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `environment` (required) | `Environment` |  | The context to name. |
| `open` | `boolean` | `true` | Collapse it for the context that needs no reminder. |
| `children` | `ReactNode` |  | The message after the name. Defaults to the description. |

### EnvironmentMark

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `tone` | `EnvironmentTone` | `"neutral"` | The shape on its own, for a page title, a tab or a favicon badge. |

## Behavior

- The trigger always shows the name beside the mark and takes the tone as a wash and border, so the context reads at a glance and in a screenshot.
- Choosing a guarded context does not switch. The question opens under that row, inside the menu, with focus on the answer that stays put; Escape or clicking away cancels.
- A number shortcut to a guarded context opens the menu at its confirmation; it never commits on its own.
- With an async onValueChange the trigger spins and, if the promise rejects, returns to the previous context and says so.
- Unlike a workspace switcher there is no search or create: the list is short, fixed and consequential.

## Motion

- Mark and name roll 10px together in 200ms, in the direction the list runs; the tone wash crossfades over 200ms.
- The confirmation opens by height in 180ms so the menu grows in place; the strip opens and closes by height in 200ms.
- Reduced motion crossfades the name and shows the confirmation and strip at once.

## Accessibility

- A menu of menuitemradio rows with aria-checked; arrow keys, Home, End, typeahead and Escape come from the menu primitive.
- The trigger's accessible name is the label plus the current context. Every tone has its own shape, so nothing depends on color.
- Switches and failed switches are announced through a polite live region; shortcuts are exposed with aria-keyshortcuts and hidden on touch.
