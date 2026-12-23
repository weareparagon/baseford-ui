# Export Menu

Split export control: pick format and scope, watch progress in the button itself.

```bash
npx shadcn@latest add weareparagon/baseford-ui/export-menu
```

Source: [components/ui/export-menu.tsx](../components/ui/export-menu.tsx)

## Usage

```tsx
import { ExportMenu } from "@/components/ui/export-menu";

<ExportMenu
  formats={[
    { value: "csv", label: "CSV", description: "One row per sample" },
    { value: "xlsx", label: "XLSX", description: "A sheet per tag" },
    { value: "pdf", label: "PDF" },
    { value: "json", label: "JSON" },
  ]}
  scopes={[
    { value: "view", label: "Current view", detail: "5,760 pts" },
    { value: "selected", label: "Selected rows", detail: "12", disabled: selected.length === 0 },
    { value: "all", label: "Everything" },
  ]}
  onExport={async ({ format, scope, signal, progress }) => {
    const job = await startExport({ format, scope, signal });
    for await (const done of job.progress()) progress(done);
    return { href: job.url, filename: job.filename };
  }}
/>
```

## Props

### ExportMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `formats` (required) | `ExportFormat[]` |  | { value, label, description? }. The label is the short name shown in the button: CSV, XLSX. |
| `scopes` | `ExportScope[]` | `[]` | { value, label, detail?, disabled? }. Omit to hide the scope section. |
| `onExport` (required) | `(request: ExportRequest) => Promise<void \| { href?, filename? }>` |  | Runs the export. The request carries format, scope, an AbortSignal and progress(0..1). Reject to fail. |
| `format` | `string` |  | Controlled format, with onFormatChange. Or defaultFormat (the first by default). |
| `scope` | `string` |  | Controlled scope, with onScopeChange. Or defaultScope (the first enabled by default). |
| `onStatusChange` | `(status, { format, scope, error? }) => void` |  | Called on exporting, ready, failed and back to idle after a cancel. |
| `onPrint` | `() => void` |  | Adds a Print row to the menu. |
| `readyTimeout` | `number` | `8000` | Milliseconds the ready state stays before returning to rest. |
| `label` | `string` | `"Export"` | The verb before the format name, and the group's accessible name. |
| `readyLabel` | `string` | `"Download ready"` | Shown with the tick when the export resolves. |
| `retryLabel` | `string` | `"Retry export"` | Shown when the export rejects. Pressing it runs the same request again. |
| `size` | `"sm" \| "md"` | `"md"` | 28px or 32px tall. |
| `disabled` | `boolean` | `false` | Disables both halves. |
| `container` | `HTMLElement \| RefObject` |  | Where the menu is portaled. |

### useExport

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onExport` (required) | `(request: ExportRequest) => Promise<ExportResult>` |  | The same lifecycle without the control. Returns { status, percent, fraction, error, result, start, cancel, retry, reset }. |
| `readyTimeout` | `number` | `8000` | Milliseconds before ready returns to idle. |
| `onStatusChange` | `(status, detail) => void` |  | Called on every change of status. |

## Behavior

- The main button runs the last chosen format and scope; the chevron opens the choices, which stay open while you pick, and an Export row that runs them.
- Every label the button can show shares one grid cell, so it is as wide as the longest and never moves the header around it.
- Progress is determinate once onExport calls progress(); until then the bar is indeterminate and the label says only Exporting.
- While an export runs the chevron becomes Cancel and aborts the request's signal; a late result from a cancelled run is ignored.
- A rejection turns the button into Retry with the error as its title; a resolved href is downloaded when Download ready is pressed.

## Motion

- Labels swap by sliding 6px in 180ms; the icon swaps on the pop spring and the tick draws in 280ms.
- The progress bar is a 2px line on the button's bottom edge, scaled from a motion value so it never re-renders per frame.
- Reduced motion keeps short fades, drops the travel and the tick draw, and holds the indeterminate bar still.

## Accessibility

- A labelled group of two buttons; the menu uses menuitemradio groups for format and scope.
- A polite live region announces the start, the result, a failure with its reason, and a cancel. Percentages are not read out.
- The main button is aria-busy while exporting; focus returns to it when the menu closes or Cancel is pressed.
