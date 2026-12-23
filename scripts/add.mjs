#!/usr/bin/env node
// Copies components from this checkout into a project, with everything they
// import. Never touches the network: npm packages are listed, not installed.
//
//   node scripts/add.mjs button tree-table --to ../my-app
//   node scripts/add.mjs all --to ../my-app/src
//
// --to is the folder that the project's "@/" alias points at. Files that
// already exist and differ are left alone unless you pass --overwrite.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values, positionals } = parseArgs({ allowPositionals: true, options: { to: { type: "string" }, overwrite: { type: "boolean", default: false } } });
const stop = (msg) => { console.error(msg); process.exit(1); };
if (!positionals.length || !values.to) stop("Usage: node scripts/add.mjs <component...> --to <project folder> [--overwrite]");
if (!fs.existsSync(values.to)) stop(`${values.to} does not exist.`);

const { items } = JSON.parse(fs.readFileSync(path.join(root, "registry.json"), "utf8"));
const byName = new Map(items.map((i) => [i.name, i]));
const wanted = new Map();
const visit = (name) => {
  if (wanted.has(name)) return;
  const item = byName.get(name) ?? stop(`There is no component called "${name}". See docs/README.md for the list.`);
  wanted.set(name, item);
  for (const d of item.registryDependencies ?? []) visit(d.split("/").pop());
};
positionals.forEach(visit);

const files = new Set([...wanted.values()].flatMap((i) => i.files.map((f) => f.path)));
const skipped = [];
let added = 0;
for (const f of files) {
  const target = path.join(values.to, f);
  const source = fs.readFileSync(path.join(root, f));
  if (fs.existsSync(target)) {
    if (source.equals(fs.readFileSync(target))) continue;
    if (!values.overwrite) { skipped.push(f); continue; }
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, source);
  added++;
}

console.log(`Added ${added} of ${files.size} files to ${values.to}.`);
if (skipped.length) console.log(`\nLeft alone because they exist and differ (--overwrite replaces them):\n${skipped.map((f) => `  ${f}`).join("\n")}`);
const packages = [...new Set([...wanted.values()].flatMap((i) => i.dependencies ?? []))].sort();
if (packages.length) console.log(`\nInstall the npm packages they use:\n  npm install ${packages.join(" ")}`);
console.log("\nImport styles/baseford.css after Tailwind in your global stylesheet, if you haven't yet.");
