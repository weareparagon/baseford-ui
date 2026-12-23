#!/usr/bin/env node
// Writes r/<name>.json, the hosted form of registry.json with sources inlined.
// Reads and writes local files only. No packages needed.
//
//   node scripts/build.mjs
//   REGISTRY_URL=https://ui.example.internal/r node scripts/build.mjs
//
// REGISTRY_URL is where r/ will be served. Items point at each other through it.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO = "weareparagon/baseford-ui";
const base = (process.env.REGISTRY_URL ?? `https://raw.githubusercontent.com/${REPO}/main/r`).replace(/\/$/, "");
const out = path.join(root, "r");
const registry = JSON.parse(fs.readFileSync(path.join(root, "registry.json"), "utf8"));
const local = (d) => (d.startsWith(`${REPO}/`) ? `${base}/${d.slice(REPO.length + 1)}.json` : d);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
const write = (name, data) => fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(data, null, 2) + "\n");
const items = registry.items.map((i) => (i.registryDependencies ? { ...i, registryDependencies: i.registryDependencies.map(local) } : i));
for (const item of items) {
  write(item.name, {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    ...item,
    files: item.files.map((f) => ({ ...f, content: fs.readFileSync(path.join(root, f.path), "utf8") })),
  });
}
write("registry", { ...registry, items });
console.log(`${items.length} items → r/ (${base})`);
