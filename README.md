# Baseford UI

An open-source React design system for operations software: dense, precise, keyboard-first and low-motion. 250 components, built on [Base UI](https://base-ui.com), [Motion](https://motion.dev) and Tailwind CSS v4.

You copy the source into your project and it becomes yours. The components load no remote fonts, scripts or analytics.

[Component docs](docs/README.md) · [Live demos](https://www.baseford.com/ui)

## Install

You need React 19, TypeScript, Tailwind CSS v4 and a project set up for the [shadcn CLI](https://ui.shadcn.com/docs/installation) (`npx shadcn@latest init`).

Add a component:

```bash
npx shadcn@latest add weareparagon/baseford-ui/button
```

Its helpers, tokens and npm packages come with it. The first time, replace the contents of your global stylesheet (`app/globals.css` in Next.js) with these two lines, adjusting the path to fit your project:

```css
@import "tailwindcss";
@import "../styles/baseford.css";
```

`shadcn init` writes its own theme into that file. If you keep it, its corners, fonts and page color win over Baseford's. In a project that already depends on that theme, add the second line and leave the rest; components work, in a mix of the two looks.

Dark is the default. Set `data-theme="light"` on `<html>` for light.

Several at once, or everything:

```bash
npx shadcn@latest add weareparagon/baseford-ui/log-viewer weareparagon/baseford-ui/tree-table
```

```bash
npx shadcn@latest add weareparagon/baseford-ui/all
```

If your project already has files such as `components/ui/button.tsx`, the CLI asks before it replaces them.

### Short names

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

### Fonts

Components use Geist and Geist Mono when they are available and system fonts when they are not. In Next.js, install the `geist` package and put `GeistSans.variable` and `GeistMono.variable` on `<html>`.

## Offline and air-gapped networks

The repo holds everything except the npm packages, which can come from your internal npm mirror. Clone it or download the ZIP, carry it across, then copy components into a project:

```bash
node scripts/add.mjs button tree-table --to ../my-app
```

The script needs only Node.js and never touches the network. It brings along the helpers, tokens and other components each one imports, and lists the npm packages to install. `--to` is the folder your `@/` alias points at, so use `../my-app/src` if your project has one. Pass `all` for everything.

### An internal registry

If your network can reach `ui.shadcn.com` but not GitHub, you can host the registry yourself. The shadcn CLI contacts that site even when it installs from another host, so fully isolated networks need the script above.

```bash
REGISTRY_URL=https://ui.example.internal/r node scripts/build.mjs
```

Serve the `r/` folder as static files, then:

```bash
npx shadcn@latest add https://ui.example.internal/r/button.json
```

## What is here

| Path | Contents |
| --- | --- |
| `components/ui` | One file per component |
| `lib` | Shared helpers: class names, icons, motion values, number formatting, controllable state |
| `styles/baseford.css` | Tokens for both themes |
| `docs` | Usage, props and accessibility notes for each component |
| `registry.json` | The registry the shadcn CLI reads |
| `r` | The same registry with sources inlined, built by `scripts/build.mjs` |
| `scripts/add.mjs` | Copies components into a project with no network |

## Contributing

Issues and pull requests are welcome. This repo is generated from Baseford's internal one, so maintainers apply accepted changes there and they arrive here with the next export.

## License

[MIT](LICENSE). Made by [Paragon Group](https://github.com/weareparagon).
