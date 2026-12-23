<a href="https://www.baseford.com/baseford-ui"><img src=".github/images/header.jpg" alt="Baseford UI. Interfaces for systems that cannot fail. 250 open-source React components." width="100%"></a>

<p align="center">
  <a href="https://www.baseford.com/ui"><b>Live demos</b></a> &nbsp;·&nbsp;
  <a href="docs/README.md"><b>Component docs</b></a> &nbsp;·&nbsp;
  <a href="#install"><b>Install</b></a> &nbsp;·&nbsp;
  <a href="#offline-and-air-gapped-networks"><b>Offline use</b></a>
</p>

# Baseford UI

An open-source React design system for operations software: plants, fleets, control rooms and the products people watch all day. Dense, precise, keyboard-first and low-motion.

It isn't a package. You copy the source into your project and it becomes yours.

```bash
npx shadcn@latest add weareparagon/baseford-ui/alarm-list
```

<table>
  <tr>
    <td width="50%"><a href="docs/console-shell.md"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/console-shell-dark.jpg"><img src=".github/images/console-shell-light.jpg" alt="Console Shell: zones, a station list, events and an inspector in one frame"></picture></a></td>
    <td width="50%"><a href="docs/alarm-list.md"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/alarm-list-dark.jpg"><img src=".github/images/alarm-list-light.jpg" alt="Alarm List: alarms by severity with acknowledge buttons"></picture></a></td>
  </tr>
  <tr>
    <td><a href="docs/console-shell.md"><b>Console Shell</b></a></td>
    <td><a href="docs/alarm-list.md"><b>Alarm List</b></a></td>
  </tr>
  <tr>
    <td><a href="docs/control-chart.md"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/control-chart-dark.jpg"><img src=".github/images/control-chart-light.jpg" alt="Control Chart: measurements against control and spec limits"></picture></a></td>
    <td><a href="docs/histogram.md"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/histogram-dark.jpg"><img src=".github/images/histogram-light.jpg" alt="Histogram: a distribution with spec limits, mean and Cpk"></picture></a></td>
  </tr>
  <tr>
    <td><a href="docs/control-chart.md"><b>Control Chart</b></a></td>
    <td><a href="docs/histogram.md"><b>Histogram</b></a></td>
  </tr>
  <tr>
    <td><a href="docs/threshold-meter.md"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/threshold-meter-dark.jpg"><img src=".github/images/threshold-meter-light.jpg" alt="Threshold Meter: readings against low and high limits"></picture></a></td>
    <td><a href="docs/log-viewer.md"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/images/log-viewer-dark.jpg"><img src=".github/images/log-viewer-light.jpg" alt="Log Viewer: a live log filtered by level"></picture></a></td>
  </tr>
  <tr>
    <td><a href="docs/threshold-meter.md"><b>Threshold Meter</b></a></td>
    <td><a href="docs/log-viewer.md"><b>Log Viewer</b></a></td>
  </tr>
</table>

## Install

You need React 19, TypeScript, Tailwind CSS v4 and a project set up for the [shadcn CLI](https://ui.shadcn.com/docs/installation).

**1. Add a component.** Its helpers, tokens and npm packages come with it.

```bash
npx shadcn@latest add weareparagon/baseford-ui/button
```

**2. Import the tokens.** The first time, replace the contents of your global stylesheet (`app/globals.css` in Next.js) with these two lines, adjusting the path to fit your project.

```css
@import "tailwindcss";
@import "../styles/baseford.css";
```

**3. Use it.**

```tsx
import { Button } from "@/components/ui/button";

<Button variant="primary">Start pump</Button>
```

To add everything at once:

```bash
npx shadcn@latest add weareparagon/baseford-ui/all
```

<details>
<summary><b>Already using a shadcn theme?</b></summary>
<br>

`shadcn init` writes its own theme into the global stylesheet. If you keep it, its corners, fonts and page color win over Baseford's. In a project that depends on that theme, add the second import and leave the rest; components work, in a mix of the two looks.

The CLI asks before it replaces a file you already have, such as `components/ui/button.tsx`.

</details>

<details>
<summary><b>Short names with @baseford</b></summary>
<br>

Add the registry to `components.json`:

```json
{
  "registries": {
    "@baseford": "https://raw.githubusercontent.com/weareparagon/baseford-ui/main/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest add @baseford/button
```

</details>

## Components

250 components. Every one has a [docs page](docs/README.md) with usage, props, and notes on behavior, motion and accessibility.

<details>
<summary><b>Browse by area</b></summary>
<br>

| Area | What it covers | Components |
| --- | --- | ---: |
| [Actions](docs/README.md#actions) | Buttons that acknowledge the press and report what happened. | 11 |
| [Text inputs](docs/README.md#text-inputs) | Fields for typing, with every state accounted for. | 10 |
| [Selection](docs/README.md#selection) | Checks, radios, switches and chips that feel physical. | 6 |
| [Sliders & dials](docs/README.md#sliders--dials) | Continuous values, dragged, stepped and scrubbed. | 6 |
| [Pickers](docs/README.md#pickers) | Choosing one or many from a list that can get long. | 7 |
| [Dates & time](docs/README.md#dates--time) | Calendars, fields and clocks that read like the locale. | 7 |
| [Scheduling](docs/README.md#scheduling) | Calendars full of events, slots and availability. | 4 |
| [Forms](docs/README.md#forms) | Validation, uploads and saving without losing work. | 11 |
| [Loading & progress](docs/README.md#loading--progress) | What the screen does while it waits, and when it fails. | 9 |
| [Notifications](docs/README.md#notifications) | Telling people something changed without shouting. | 9 |
| [Dialogs & sheets](docs/README.md#dialogs--sheets) | Surfaces that open over the page and give focus back. | 4 |
| [Menus & tooltips](docs/README.md#menus--tooltips) | Actions tucked behind a trigger, found in one move. | 12 |
| [Command & search](docs/README.md#command--search) | Keyboard-first finding, filtering and jumping. | 10 |
| [Page navigation](docs/README.md#page-navigation) | Moving through the parts of one page or flow. | 10 |
| [Shells & layouts](docs/README.md#shells--layouts) | The frame of a product: bars, panes, panels and the grid they sit in. | 10 |
| [App navigation](docs/README.md#app-navigation) | Sidebars, rails and switchers for moving around a product. | 9 |
| [Disclosure](docs/README.md#disclosure) | Showing more on request, and putting it back. | 3 |
| [Scroll](docs/README.md#scroll) | Headers, progress and reveals tied to the scroll position. | 3 |
| [Tables](docs/README.md#tables) | Dense rows people sort, select, edit and act on. | 12 |
| [Numbers & metrics](docs/README.md#numbers--metrics) | Single values that change, with their direction and their limit. | 4 |
| [Charts](docs/README.md#charts) | Hand-drawn SVG charts with real axes, a keyboard and a table behind them. | 21 |
| [Status & monitoring](docs/README.md#status--monitoring) | Live state, alarms, limits and clocks for rooms that watch systems. | 10 |
| [Identity & display](docs/README.md#identity--display) | Avatars, badges, tags and the small labels around them. | 7 |
| [Media](docs/README.md#media) | Images, video and audio, loaded and handled with care. | 5 |
| [Text & content](docs/README.md#text--content) | Type that arrives, changes and truncates gracefully. | 2 |
| [Gestures & drag](docs/README.md#gestures--drag) | Things you pick up, throw, swipe and drop. | 4 |
| [Collaboration](docs/README.md#collaboration) | Other people in the same place, at the same time. | 5 |
| [Messaging](docs/README.md#messaging) | Threads, composers and receipts for conversations. | 6 |
| [AI conversation](docs/README.md#ai-conversation) | Prompting, streaming and steering a model's reply. | 1 |
| [AI agents](docs/README.md#ai-agents) | Tools, plans, approvals and runs you can watch. | 6 |
| [Auth & onboarding](docs/README.md#auth--onboarding) | Signing in, setting up and the first five minutes. | 4 |
| [Settings](docs/README.md#settings) | Preferences, keys and the dangerous buttons. | 7 |
| [Security & compliance](docs/README.md#security--compliance) | Markings, consent, sign-off and the record of who did what. | 8 |
| [Developer](docs/README.md#developer) | Code, logs, diffs and status for technical products. | 7 |

</details>

## Theming

[`styles/baseford.css`](styles/baseford.css) holds every value the components read. Change it there to make it yours.

| Tokens | Role |
| --- | --- |
| `--page` `--frame` `--raised` `--hover` | Surfaces, back to front |
| `--line` `--line-2` | Dividers, then control borders |
| `--fg` to `--fg-4` | Text, from primary to disabled |
| `--signal` | The one accent |
| `--danger` `--warning` `--success` `--info` | State, never decoration |

Dark is the default. Set `data-theme="light"` on `<html>` for light.

Components use Geist and Geist Mono when they are available, and system fonts when they are not. In Next.js, install the `geist` package and put `GeistSans.variable` and `GeistMono.variable` on `<html>`.

## Offline and air-gapped networks

The components load no remote fonts, scripts or analytics, and this repo holds everything except the npm packages. Clone it or download the ZIP, carry it across, then copy components into a project:

```bash
node scripts/add.mjs button alarm-list --to ../my-app
```

The script needs only Node.js and never touches the network. It brings along everything each component imports and lists the npm packages to install from your internal mirror. `--to` is the folder your `@/` alias points at. Pass `all` for everything.

<details>
<summary><b>Hosting the registry yourself</b></summary>
<br>

The shadcn CLI contacts `ui.shadcn.com` even when it installs from another host. An internal registry suits networks that can reach that site but not GitHub; fully isolated networks need the script above.

```bash
REGISTRY_URL=https://ui.example.internal/r node scripts/build.mjs
```

Serve the `r/` folder as static files, then:

```bash
npx shadcn@latest add https://ui.example.internal/r/button.json
```

</details>

## Built on

[Base UI](https://base-ui.com) for focus, keyboard and ARIA. [Motion](https://motion.dev) for movement. [Tailwind CSS](https://tailwindcss.com) for styling. A few components also use [Floating UI](https://floating-ui.com) or [Sugar High](https://github.com/huozhi/sugar-high). Charts and icons are drawn in the source, so there is no chart, date or icon library to install.

## Contributing

Issues and pull requests are welcome. This repo is generated from Baseford's internal one, so maintainers apply accepted changes there and they arrive here with the next export.

## License

[MIT](LICENSE). Made by [Baseford](https://www.baseford.com), a Paragon Group company.
