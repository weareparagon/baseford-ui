# Command Pages

Palette pages that slide in, land on the current choice and remember the way back.

```bash
npx shadcn@latest add weareparagon/baseford-ui/command-pages
```

Source: [components/ui/command-pages.tsx](../components/ui/command-pages.tsx)

## Usage

```tsx
import { CommandPages } from "@/components/ui/command-pages";


<CommandPages
  pages={{
    root: {
      title: "WO-2231",
      groups: [{ heading: "Settings", items: [{ id: "theme", label: "Change theme…", to: "theme" }] }],
    },
    theme: {
      title: "Theme",
      placeholder: "Change theme…",
      groups: [{
        heading: "Theme",
        items: ["system", "light", "dark"].map((t) => ({
          id: t, label: t, checked: theme === t, onSelect: () => setTheme(t),
        })),
      }],
    },
  }}
>
  <CommandPaletteTrigger />
</CommandPages>
```

## Props

### CommandPages

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pages` (required) | `Record<string, CommandPage>` |  | Every page by id: { title, placeholder?, groups }. |
| `root` | `string` | `"root"` | The page it opens on. |
| `open` | `boolean` |  | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Uncontrolled initial state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when it opens or closes. |
| `onPageChange` | `(stack: string[]) => void` |  | The page stack, root first, whenever you go in or back. |
| `hotkey` | `string \| false` | `"mod+k"` | Opens and closes it. |
| `hotkeyTarget` | `RefObject<HTMLElement>` |  | Scope the hotkey to an element. |
| `onSelect` | `(item: CommandPagesItem) => void` |  | Called for every item that runs. |
| `container` | `HTMLElement \| RefObject<HTMLElement>` |  | Render inside this element instead of the body. |
| `label` | `string` | `"Command palette"` | Accessible name of the dialog. |
| `footer` | `ReactNode` |  | Right side of the footer. |

### CommandPagesItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `to` | `string` |  | Open this page instead of running. Shows a chevron that nudges on highlight. |
| `checked` | `boolean` |  | The current choice among options: drawn as a tick, and where the highlight lands on entering the page. |
| `…CommandItem` | `` |  | Everything a Command Palette item takes: id, label, icon, hint, keywords, shortcut, onSelect (sync or async), keepOpen, disabled. |

## Behavior

- Backspace in an empty field and Escape both go back one page; Escape closes only from the root. Each breadcrumb chip is a button that jumps back to its page.
- Every level remembers its query and scroll position, and going back highlights the row you came in through.
- Entering an options page highlights the current choice rather than the first row, so Enter on arrival keeps things as they are.
- Typing on the root also searches every page's items, grouped under the page title ("dark" finds Theme › Dark).

## Motion

- The page you leave is copied and slides 16px out in 120ms with an ease-in while the new one slides 16px in over 200ms on the expo ease-out; the list height eases in 180ms. Typing never slides.
- Chips pop in on the pop spring from 0.9 with a 2px blur, and the field glides aside on the snappy spring rather than jumping.
- Chosen with the pointer, an option's tick draws in 240ms and the palette closes 260ms later. Chosen with Enter it closes on the same frame. Reduced motion keeps fades only.

## Accessibility

- The same dialog, combobox and listbox model as Command Palette. The chips sit in a nav labeled Pages; the last has aria-current=page.
- Arriving on a page announces its name and option count; the landing highlight is set by real arrow-key steps so screen readers hear it.
- The chosen option carries a visually hidden "Selected" with its tick.
