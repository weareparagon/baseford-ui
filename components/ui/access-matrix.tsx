"use client";
import { Tooltip } from "@base-ui/react/tooltip";
import { memo, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ChevronDown, Loader, Lock } from "@/lib/icons";
import { useControllableState } from "@/lib/use-controllable-state";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type AccessState = "granted" | "denied" | "inherited";

export type AccessRole = { id: string; label: string };

export type AccessPermission = {
  id: string;
  label: string;
  /** Shown as the row header's title, for the full sentence behind a short label. */
  description?: string;
  /** This row's cells cycle inherited → granted → denied. Defaults to the matrix's `triState`. */
  triState?: boolean;
};

export type AccessGroup = { id: string; label: string; permissions: AccessPermission[] };

/** Permission id → role id → state. A missing cell reads as denied, or inherited on a tri-state row. */
export type AccessMatrixValue = Record<string, Record<string, AccessState>>;

export type AccessChange = { permission: string; role: string; from: AccessState; to: AccessState };

type Check = "all" | "some" | "none";
type Active = { r: string; c: number } | null;

const word: Record<AccessState, string> = { granted: "Granted", denied: "Denied", inherited: "Inherited" };
const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

const read = (value: AccessMatrixValue | undefined, perm: AccessPermission, role: string, tri: boolean): AccessState =>
  value?.[perm.id]?.[role] ?? (tri ? "inherited" : "denied");

/** A saved matrix with a set of edits laid over it. */
export function applyAccessChanges(value: AccessMatrixValue, changes: readonly AccessChange[]): AccessMatrixValue {
  const next: AccessMatrixValue = { ...value };
  for (const c of changes) next[c.permission] = { ...next[c.permission], [c.role]: c.to };
  return next;
}

/* ------------------------------------------------------------------ */
/* AccessMatrix                                                        */
/* ------------------------------------------------------------------ */

export type AccessMatrixProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> & {
  roles: AccessRole[];
  groups: AccessGroup[];
  /** Names the grid for assistive tech. */
  caption: string;
  /** The saved matrix. Edits are held as a draft on top of it until they are saved or discarded. */
  value?: AccessMatrixValue;
  defaultValue?: AccessMatrixValue;
  /** Called with the new matrix once a save succeeds. */
  onValueChange?: (value: AccessMatrixValue) => void;
  /** Persist the draft. Return a promise; if it rejects, the draft stays and the bar says so. */
  onSave?: (next: AccessMatrixValue, changes: AccessChange[]) => void | Promise<void>;
  /** Called whenever the set of unsaved edits changes. */
  onChangesChange?: (changes: AccessChange[]) => void;
  /** Every row is tri-state unless the permission says otherwise. */
  triState?: boolean;
  /** What an inherited cell resolves to, drawn faintly inside it. Defaults to denied. */
  inherits?: (permission: AccessPermission, role: AccessRole) => "granted" | "denied";
  /** Return the reason a cell can't be changed. Keep this function stable (module scope or useCallback) on large matrices. */
  locked?: (permission: AccessPermission, role: AccessRole) => string | false | null | undefined;
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (groupIds: string[]) => void;
  /** Show the matrix without letting it be edited. */
  readOnly?: boolean;
  size?: "sm" | "md";
  /** Pixel width of each role column. */
  columnWidth?: number;
};

const HEAD = 68;

export function AccessMatrix({
  roles,
  groups,
  caption,
  value: valueProp,
  defaultValue = {},
  onValueChange,
  onSave,
  onChangesChange,
  triState = false,
  inherits,
  locked,
  collapsed: collapsedProp,
  defaultCollapsed = [],
  onCollapsedChange,
  readOnly = false,
  size = "md",
  columnWidth = 76,
  className,
  ...rest
}: AccessMatrixProps) {
  const [saved, setSaved] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const [collapsed, setCollapsed] = useControllableState({ value: collapsedProp, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  const [edits, setEditsState] = useState<AccessMatrixValue>({});
  const [active, setActive] = useState<Active>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const [announcement, setAnnouncement] = useState("");
  const [tip, setTip] = useState<{ el: HTMLElement; text: string } | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const [scrolled, setScrolled] = useState({ x: false, y: false });
  const table = useRef<HTMLTableElement>(null);
  // The column the arrows are travelling down, kept while passing through group rows that only have one cell.
  const wantCol = useRef(0);
  const uid = useId();

  const perms = useMemo(() => groups.flatMap((g) => g.permissions), [groups]);
  const isTri = (p: AccessPermission) => p.triState ?? triState;
  const current = (p: AccessPermission, role: string) => edits[p.id]?.[role] ?? read(saved, p, role, isTri(p));
  const lockOf = (p: AccessPermission, role: AccessRole) => (locked ? locked(p, role) || undefined : undefined);

  const changes = useMemo(() => {
    const out: AccessChange[] = [];
    for (const p of perms) {
      const row = edits[p.id];
      if (!row) continue;
      for (const role of roles) {
        const to = row[role.id];
        const from = read(saved, p, role.id, p.triState ?? triState);
        if (to && to !== from) out.push({ permission: p.id, role: role.id, from, to });
      }
    }
    return out;
  }, [edits, perms, roles, saved, triState]);

  const busy = status === "saving";
  const frozen = readOnly || busy;

  const setEdits = (next: AccessMatrixValue) => {
    setEditsState(next);
    if (status === "failed") setStatus("idle");
    if (onChangesChange) {
      const out: AccessChange[] = [];
      for (const p of perms)
        for (const role of roles) {
          const to = next[p.id]?.[role.id];
          const from = read(saved, p, role.id, isTri(p));
          if (to && to !== from) out.push({ permission: p.id, role: role.id, from, to });
        }
      onChangesChange(out);
    }
  };

  // Write a batch of cells into the draft. A cell set back to its saved state stops being an edit.
  const write = (cells: { p: AccessPermission; role: string; to: AccessState }[]) => {
    const next = { ...edits };
    for (const { p, role, to } of cells) {
      const row = { ...next[p.id] };
      if (to === read(saved, p, role, isTri(p))) delete row[role];
      else row[role] = to;
      if (Object.keys(row).length) next[p.id] = row;
      else delete next[p.id];
    }
    setEdits(next);
  };

  const cycle = (p: AccessPermission, state: AccessState): AccessState =>
    isTri(p) ? (state === "inherited" ? "granted" : state === "granted" ? "denied" : "inherited") : state === "granted" ? "denied" : "granted";
  const off = (p: AccessPermission): AccessState => (isTri(p) ? "inherited" : "denied");

  const tally = (cells: { p: AccessPermission; role: AccessRole }[]): Check => {
    let on = 0;
    let total = 0;
    for (const { p, role } of cells) {
      if (lockOf(p, role)) continue;
      total++;
      if (current(p, role.id) === "granted") on++;
    }
    return total > 0 && on === total ? "all" : on > 0 ? "some" : "none";
  };

  const setMany = (cells: { p: AccessPermission; role: AccessRole }[], name: string) => {
    const open = cells.filter(({ p, role }) => !lockOf(p, role));
    if (!open.length) return;
    const grant = tally(cells) !== "all";
    write(open.map(({ p, role }) => ({ p, role: role.id, to: grant ? "granted" : off(p) })));
    setAnnouncement(`${name}: ${grant ? "granted" : "cleared"} for ${open.length} ${open.length === 1 ? "cell" : "cells"}`);
  };

  const activate = (el: HTMLElement) => {
    const r = el.dataset.r!;
    const c = Number(el.dataset.c);
    const kind = el.dataset.kind;
    if (el.getAttribute("aria-disabled") === "true") return;
    if (kind === "group") {
      const id = r.slice(2);
      setCollapsed(collapsed.includes(id) ? collapsed.filter((g) => g !== id) : [...collapsed, id]);
      return;
    }
    if (frozen) return;
    if (kind === "col") {
      const role = roles[c - 1];
      setMany(perms.map((p) => ({ p, role })), role.label);
    } else if (kind === "row") {
      const p = perms.find((x) => x.id === r)!;
      setMany(roles.map((role) => ({ p, role })), p.label);
    } else if (kind === "cell" && !el.dataset.locked) {
      const p = perms.find((x) => x.id === r)!;
      const role = roles[c - 1];
      write([{ p, role: role.id, to: cycle(p, current(p, role.id)) }]);
    }
  };

  const rowOrder = ["head", ...groups.flatMap((g) => [`g:${g.id}`, ...(collapsed.includes(g.id) ? [] : g.permissions.map((p) => p.id))])];
  const find = (r: string, c: number) => table.current?.querySelector<HTMLElement>(`[data-r="${CSS.escape(r)}"][data-c="${c}"]`);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTableElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-r]");
    if (!el) return;
    const r = el.dataset.r!;
    const c = Number(el.dataset.c);
    const ri = rowOrder.indexOf(r);
    const last = roles.length;
    let target: HTMLElement | null | undefined;
    const vertical = (step: number) => {
      // A group row has one cell and the header has none over the names: land on the nearest thing they do have.
      for (let i = ri + step; i >= 0 && i < rowOrder.length; i += step) {
        target = find(rowOrder[i], wantCol.current) ?? find(rowOrder[i], rowOrder[i] === "head" ? 1 : 0);
        if (target) return;
      }
    };
    switch (e.key) {
      case "ArrowRight":
        target = find(r, c + 1);
        break;
      case "ArrowLeft":
        target = find(r, c - 1);
        break;
      case "ArrowDown":
        vertical(1);
        break;
      case "ArrowUp":
        vertical(-1);
        break;
      case "Home":
        target = e.ctrlKey || e.metaKey ? find(rowOrder[1], 0) : (find(r, 0) ?? find(r, 1));
        break;
      case "End":
        target = e.ctrlKey || e.metaKey ? (find(rowOrder.at(-1)!, last) ?? find(rowOrder.at(-1)!, 0)) : (find(r, last) ?? find(r, 0));
        break;
      case " ":
      case "Enter":
        // Buttons activate themselves; plain grid cells need the keys handled here.
        if (el.dataset.kind !== "cell") return;
        e.preventDefault();
        activate(el);
        return;
      default:
        return;
    }
    e.preventDefault();
    if (!target) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Home" || e.key === "End") wantCol.current = Number(target.dataset.c);
    target.focus();
  };

  const showTip = (el: HTMLElement | null) => {
    if (el?.dataset.locked) {
      setTip({ el, text: el.dataset.locked });
      setTipOpen(true);
    } else setTipOpen(false);
  };

  const save = async () => {
    if (!changes.length || busy) return;
    const next = applyAccessChanges(saved, changes);
    const n = changes.length;
    setStatus("saving");
    try {
      await onSave?.(next, changes);
      setSaved(next);
      setEditsState({});
      onChangesChange?.([]);
      setStatus("idle");
      setAnnouncement(`${n} ${n === 1 ? "change" : "changes"} saved`);
    } catch {
      setStatus("failed");
      setAnnouncement("The changes could not be saved and are still here");
    }
  };

  const discard = () => {
    const n = changes.length;
    setEdits({});
    setAnnouncement(`${n} ${n === 1 ? "change" : "changes"} discarded`);
  };

  // The one tab stop: wherever the arrows last were, else the first group.
  const stop: Active = active && rowOrder.includes(active.r) ? active : { r: rowOrder[1] ?? "head", c: 0 };
  const h = size === "sm" ? "h-8" : "h-10";
  const dirty = changes.length > 0;

  return (
    <div
      data-size={size}
      data-dirty={dirty || undefined}
      aria-busy={busy || undefined}
      className={cn("@container relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-frame", className)}
      {...rest}
    >
      <div
        data-scroll-x={scrolled.x || undefined}
        data-scroll-y={scrolled.y || undefined}
        onScroll={(e) => {
          const x = Math.abs(e.currentTarget.scrollLeft) > 1;
          const y = e.currentTarget.scrollTop > 1;
          if (x !== scrolled.x || y !== scrolled.y) setScrolled({ x, y });
          if (tipOpen) setTipOpen(false);
        }}
        // Focus moved by the arrows lands clear of the sticky header and the sticky names.
        style={{ scrollPaddingTop: HEAD + (size === "sm" ? 32 : 36) }}
        className="max-h-[inherit] min-h-0 flex-1 scroll-pl-[220px] overflow-auto overscroll-contain @max-[32rem]:scroll-pl-[148px]"
      >
        <table
          ref={table}
          role="grid"
          aria-label={caption}
          aria-readonly={readOnly || undefined}
          aria-rowcount={perms.length + groups.length + 1}
          aria-colcount={roles.length + 1}
          onKeyDown={onKeyDown}
          onClick={(e) => {
            const el = (e.target as HTMLElement).closest<HTMLElement>("[data-r]");
            if (!el) return;
            wantCol.current = Number(el.dataset.c);
            activate(el);
          }}
          onFocus={(e) => {
            const el = (e.target as HTMLElement).closest<HTMLElement>("[data-r]");
            if (!el) return;
            const next = { r: el.dataset.r!, c: Number(el.dataset.c) };
            if (active?.r !== next.r || active.c !== next.c) setActive(next);
            // Only a keyboard focus explains itself; a click already had the pointer over the cell.
            if (el.matches(":focus-visible")) showTip(el);
          }}
          onBlur={() => setTipOpen(false)}
          onPointerOver={(e) => {
            if (e.pointerType !== "mouse") return;
            showTip((e.target as HTMLElement).closest<HTMLElement>("[data-locked]"));
          }}
          onPointerLeave={() => setTipOpen(false)}
          className="w-full border-separate border-spacing-0 text-[13px]"
        >
          <thead>
            <tr role="row">
              <th
                role="columnheader"
                scope="col"
                style={{ height: HEAD }}
                className={cn(
                  "sticky left-0 top-0 z-[calc(var(--z-sticky)+2)] w-full min-w-[220px] border-b border-line bg-frame px-3 pb-2.5 text-left align-bottom font-mono text-2xs font-normal uppercase tracking-[0.08em] text-fg-3 @max-[32rem]:min-w-[148px]",
                  edge,
                )}
              >
                Permission
              </th>
              {roles.map((role, i) => {
                const state = tally(perms.map((p) => ({ p, role })));
                return (
                  <th
                    key={role.id}
                    role="columnheader"
                    scope="col"
                    style={{ width: columnWidth, minWidth: columnWidth, maxWidth: columnWidth, height: HEAD }}
                    className={cn("sticky top-0 z-[calc(var(--z-sticky)+1)] border-b border-line bg-frame px-1 pb-2.5 pt-2 align-bottom font-normal", shade)}
                  >
                    <span className="flex flex-col items-center gap-1.5">
                      <span title={role.label} className="line-clamp-2 text-center text-[12px] font-medium leading-[15px] text-fg-2">
                        {role.label}
                      </span>
                      {readOnly ? null : (
                        <HeaderBox
                          state={state}
                          r="head"
                          c={i + 1}
                          kind="col"
                          tabIndex={stop.r === "head" && stop.c === i + 1 ? 0 : -1}
                          disabled={busy}
                          label={`${role.label}: all permissions`}
                        />
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          {groups.map((group) => {
            const open = !collapsed.includes(group.id);
            const r = `g:${group.id}`;
            const changed = group.permissions.reduce((n, p) => n + changes.filter((c) => c.permission === p.id).length, 0);
            return (
              <tbody key={group.id} role="rowgroup">
                <tr role="row">
                  {/* The header spans the grid and its button pins to the left edge, so a long group name is never cut to the first column. */}
                  <th role="rowheader" scope="rowgroup" colSpan={roles.length + 1} style={{ top: HEAD }} className="sticky z-(--z-sticky) border-b border-line bg-raised p-0 text-left font-normal">
                    <button
                      type="button"
                      data-r={r}
                      data-c={0}
                      data-kind="group"
                      tabIndex={stop.r === r ? 0 : -1}
                      aria-expanded={open}
                      className={cn(
                        "group/toggle sticky left-0 flex w-max max-w-[min(100cqw,28rem)] select-none items-center gap-1.5 pl-2 pr-3 text-left outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-fg-3",
                        size === "sm" ? "h-8" : "h-9",
                      )}
                    >
                      <span className="grid size-5 shrink-0 place-items-center rounded-md text-fg-3 transition-[background-color,color,scale] duration-150 group-hover/toggle:bg-fg/5 group-hover/toggle:text-fg group-active/toggle:scale-[0.9]">
                        <ChevronDown size={14} className="-rotate-90 transition-transform duration-150 ease-out-expo group-aria-expanded/toggle:rotate-0 motion-reduce:transition-none" />
                      </span>
                      <span className="min-w-0 truncate text-[12.5px] font-medium text-fg">{group.label}</span>
                      <span className="shrink-0 pl-1 text-[12px] text-fg-4 tabular">
                        {group.permissions.length}
                        {changed > 0 && <span className="text-fg-2"> · {changed} changed</span>}
                      </span>
                    </button>
                  </th>
                </tr>
                {open &&
                  group.permissions.map((p) => (
                    <MatrixRow
                      key={p.id}
                      permission={p}
                      roles={roles}
                      base={saved[p.id]}
                      edits={edits[p.id]}
                      tri={isTri(p)}
                      inherits={inherits}
                      locked={locked}
                      activeCol={stop.r === p.id ? stop.c : -1}
                      columnWidth={columnWidth}
                      h={h}
                      readOnly={readOnly}
                      busy={busy}
                    />
                  ))}
              </tbody>
            );
          })}
        </table>
      </div>

      {/* The bar takes its own strip under the grid, so it never covers the last row. */}
      <div
        inert={!dirty}
        data-open={dirty || undefined}
        className="grid shrink-0 grid-rows-[0fr] transition-[grid-template-rows] duration-150 ease-out-expo data-open:grid-rows-[1fr] motion-reduce:transition-none"
      >
        <div className="min-h-0 overflow-hidden">
          <div role="group" aria-labelledby={`${uid}-count`} className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 border-t border-line bg-raised px-3 py-1.5">
            <p id={`${uid}-count`} className={cn("mr-auto min-w-0 text-[12.5px]", status === "failed" ? "text-danger" : "text-fg")}>
              {status === "failed" ? (
                "Couldn’t save. Your changes are still here."
              ) : (
                <>
                  <span className="font-medium tabular">{changes.length || 1}</span> unsaved {changes.length <= 1 ? "change" : "changes"}
                </>
              )}
            </p>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" disabled={busy} onClick={discard} className={cn(barButton, "text-fg-2 hover:bg-hover hover:text-fg")}>
                Discard
              </button>
              <button type="button" aria-disabled={busy || undefined} onClick={save} className={cn(barButton, "bg-fg text-frame hover:bg-fg/90", busy && "pointer-events-none")}>
                <span className={cn("transition-opacity duration-150", busy && "opacity-0")}>{status === "failed" ? "Try again" : "Save changes"}</span>
                {busy && (
                  <span aria-hidden className="absolute inset-0 grid place-items-center">
                    <Loader size={14} className="motion-safe:animate-spin" />
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* One tooltip for every locked cell, moved to whichever one is under the pointer or holds focus. */}
      <Tooltip.Root open={tipOpen && !!tip}>
        <Tooltip.Portal>
          <Tooltip.Positioner anchor={tip?.el} side="top" sideOffset={2} collisionPadding={8} className="z-(--z-tooltip)">
            <Tooltip.Popup
              className={cn(
                "flex w-max max-w-64 origin-(--transform-origin) items-start gap-1.5 rounded-md border border-line-2 bg-raised px-2 py-1 text-[12px] leading-4 text-fg-2 shadow-pop",
                "transition-[opacity,scale] duration-150 ease-out-expo data-starting-style:scale-96 data-starting-style:opacity-0",
                "data-ending-style:opacity-0 data-ending-style:duration-100 data-instant:transition-none motion-reduce:data-starting-style:scale-100",
              )}
            >
              <Lock size={12} className="mt-0.5 shrink-0 text-fg-3" />
              {tip?.text}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>

      <span role="status" aria-live="polite" className="sr-only">
        {busy ? "Saving" : announcement}
      </span>
    </div>
  );
}

// The sticky edges cast a short shade only while something is scrolled beneath them.
const edge =
  "after:pointer-events-none after:absolute after:inset-y-0 after:left-full after:w-2 after:border-l after:border-line after:bg-linear-to-r after:from-overlay/60 after:to-transparent after:opacity-0 after:transition-opacity after:duration-200 after:content-[''] in-data-scroll-x:after:opacity-100";
const shade =
  "before:pointer-events-none before:absolute before:inset-x-0 before:top-full before:h-2 before:bg-linear-to-b before:from-overlay before:to-transparent before:opacity-0 before:transition-opacity before:duration-200 before:content-[''] in-data-scroll-y:before:opacity-40";
const barButton = cn(
  "relative inline-flex h-7 shrink-0 select-none items-center justify-center rounded-md px-2.5 text-[12.5px] font-medium @max-[24rem]:px-2",
  "transition-[background-color,color,scale] duration-150 active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-50",
  "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
  focusRing,
);

/* ------------------------------------------------------------------ */
/* A row: memoized, so an edit or a focus move redraws one row, not sixty */
/* ------------------------------------------------------------------ */

type RowProps = {
  permission: AccessPermission;
  roles: AccessRole[];
  base: Record<string, AccessState> | undefined;
  edits: Record<string, AccessState> | undefined;
  tri: boolean;
  inherits: AccessMatrixProps["inherits"];
  locked: AccessMatrixProps["locked"];
  activeCol: number;
  columnWidth: number;
  h: string;
  readOnly: boolean;
  busy: boolean;
};

const MatrixRow = memo(function MatrixRow({ permission: p, roles, base, edits, tri, inherits, locked, activeCol, columnWidth, h, readOnly, busy }: RowProps) {
  const fallback: AccessState = tri ? "inherited" : "denied";
  let on = 0;
  let total = 0;
  const cells = roles.map((role) => {
    const saved = base?.[role.id] ?? fallback;
    const state = edits?.[role.id] ?? saved;
    const reason = locked ? locked(p, role) || undefined : undefined;
    if (!reason) {
      total++;
      if (state === "granted") on++;
    }
    return { role, saved, state, reason, effective: state === "inherited" ? (inherits?.(p, role) ?? "denied") : state };
  });
  const check: Check = total > 0 && on === total ? "all" : on > 0 ? "some" : "none";

  return (
    <tr role="row" className="group/row">
      <th
        role="rowheader"
        scope="row"
        className={cn("sticky left-0 z-[1] border-b border-line bg-frame px-3 text-left font-normal transition-colors duration-150 group-last/row:[tbody:last-child_&]:border-b-0", h, edge)}
      >
        <span className="flex items-center gap-2.5">
          {readOnly ? null : <HeaderBox state={check} r={p.id} c={0} kind="row" tabIndex={activeCol === 0 ? 0 : -1} disabled={busy || total === 0} label={`${p.label}: all roles`} />}
          <span title={p.description ?? p.label} className="block w-0 min-w-0 flex-1 truncate text-fg">
            {p.label}
          </span>
        </span>
      </th>
      {cells.map(({ role, saved, state, reason, effective }, i) => {
        const pending = state !== saved;
        return (
          <td
            key={role.id}
            role="gridcell"
            data-r={p.id}
            data-c={i + 1}
            data-kind="cell"
            data-state={state}
            data-pending={pending || undefined}
            data-locked={reason}
            tabIndex={activeCol === i + 1 ? 0 : -1}
            aria-disabled={reason ? true : undefined}
            aria-readonly={readOnly || undefined}
            aria-label={`${p.label}, ${role.label}: ${word[state]}${state === "inherited" ? ` (${effective})` : ""}${pending ? `, changed from ${word[saved].toLowerCase()}` : ""}${reason ? `. Locked: ${reason}` : ""}`}
            style={{ width: columnWidth, minWidth: columnWidth, maxWidth: columnWidth }}
            className={cn(
              "group/cell relative select-none border-b border-line p-0 outline-none transition-colors duration-150 group-last/row:[tbody:last-child_&]:border-b-0",
              "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-fg-3",
              h,
              pending && "bg-hover",
              !reason && !readOnly && "cursor-pointer hover:bg-hover",
            )}
          >
            <span className="flex h-full items-center justify-center">
              <Glyph state={state} effective={effective} locked={!!reason} tri={tri} />
              {reason && (
                <span aria-hidden className="absolute left-[calc(50%+12px)] text-fg-4">
                  <Lock size={11} />
                </span>
              )}
            </span>
            {/* An unsaved cell folds its corner, a mark that does not rely on the wash behind it. */}
            {pending && <span aria-hidden className="absolute right-0 top-0 size-0 border-l-[7px] border-t-[7px] border-l-transparent border-t-fg-2" />}
          </td>
        );
      })}
    </tr>
  );
});

/* ------------------------------------------------------------------ */
/* Glyphs                                                              */
/* ------------------------------------------------------------------ */

const CHECK = "M3.75 8.25 6.75 11.25 12.25 4.75";
const CROSS = "m5 5 6 6M11 5l-6 6";
const stroke = "transition-[stroke-dashoffset] duration-150 ease-out-expo motion-reduce:transition-none";

/** Granted is a filled tick, denied an outlined cross, inherited a dashed box holding a faint copy of what it resolves to. */
function Glyph({ state, effective, locked, tri }: { state: AccessState; effective: AccessState; locked: boolean; tri: boolean }) {
  const tick = effective === "granted";
  const cross = tri && effective === "denied";
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 shrink-0 place-items-center rounded-[3px] border transition-[background-color,border-color,color,scale] duration-150 ease-out-expo motion-safe:group-active/cell:scale-[0.86] motion-reduce:transition-none",
        state === "inherited"
          ? "border-dashed border-fg-4 bg-transparent text-fg-3"
          : state === "granted"
            ? locked
              ? "border-transparent bg-fg-4 text-frame"
              : "border-fg bg-fg text-frame"
            : cn("bg-raised text-fg-2", locked ? "border-line-2" : tri ? "border-fg-3" : "border-fg-4 group-hover/cell:border-fg-3"),
      )}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className="size-full">
        <path d={CHECK} pathLength={1} strokeDasharray={1} strokeDashoffset={tick ? 0 : 1} opacity={tick ? 1 : 0} className={stroke} />
        <path d={CROSS} pathLength={1} strokeDasharray={1} strokeDashoffset={cross ? 0 : 1} opacity={cross ? 1 : 0} strokeWidth={1.6} className={stroke} />
      </svg>
    </span>
  );
}

/** The checkbox in a row or column header: ticked when every unlocked cell is granted, a dash when only some are. */
function HeaderBox({ state, r, c, kind, tabIndex, disabled, label }: { state: Check; r: string; c: number; kind: "row" | "col"; tabIndex: number; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === "all" ? true : state === "some" ? "mixed" : false}
      aria-label={label}
      aria-disabled={disabled || undefined}
      data-r={r}
      data-c={c}
      data-kind={kind}
      tabIndex={tabIndex}
      className={cn(
        "relative grid size-4 shrink-0 place-items-center rounded-[3px] border",
        "transition-[background-color,border-color,scale] duration-150 ease-out-expo motion-safe:active:scale-[0.86] motion-reduce:transition-none",
        "after:absolute after:-inset-2.5 after:content-['']",
        focusRing,
        // Mixed stays outlined: a column of solid dashes would outweigh the cells it summarizes.
        state === "all" ? "border-fg bg-fg text-frame" : state === "some" ? "border-fg-3 bg-raised text-fg-2 hover:border-fg-2" : "border-fg-4 bg-raised hover:border-fg-3",
        disabled && "pointer-events-none opacity-40",
      )}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="pointer-events-none size-full">
        <path d={CHECK} pathLength={1} strokeDasharray={1} strokeDashoffset={state === "all" ? 0 : 1} opacity={state === "all" ? 1 : 0} className={stroke} />
        <path d="M4.5 8h7" opacity={state === "some" ? 1 : 0} className="transition-opacity duration-100" />
      </svg>
    </button>
  );
}
