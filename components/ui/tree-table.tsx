"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ChevronRight, Loader } from "@/lib/icons";
import { useControllableState } from "@/lib/use-controllable-state";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type TreeTableRollup = "sum" | "avg" | "min" | "max" | ((values: number[]) => number | null);

export type TreeTableColumn<T> = {
  key: string;
  header: React.ReactNode;
  /** What the cell shows. Defaults to `row[key]`. The first column is the tree column and gets the indent and chevron. */
  cell?: (row: T) => React.ReactNode;
  /** Right-aligned, tabular figures. */
  numeric?: boolean;
  width?: number | string;
  className?: string;
  /** The number behind this cell, for roll-ups. */
  value?: (row: T) => number | null | undefined;
  /** Parent rows show this aggregate of their leaf descendants' values, in a quieter weight. */
  rollup?: TreeTableRollup;
  /** Formats a rolled-up number, and a leaf's value when there is no `cell`. */
  format?: (value: number) => React.ReactNode;
};

type Loaded<T> = Record<string, T[] | "loading" | "error">;
type Tri = "all" | "some" | "none";

type Flat<T> =
  | { kind: "row"; id: string; row: T; level: number; parent: string | null; pos: number; size: number; branch: boolean; open: boolean }
  | { kind: "status"; id: string; status: "loading" | "error" | "empty"; row: T; level: number; parent: string };

const INDENT = 18;
const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

function aggregate(values: number[], how: TreeTableRollup): number | null {
  if (typeof how === "function") return how(values);
  if (!values.length) return null;
  if (how === "min") return Math.min(...values);
  if (how === "max") return Math.max(...values);
  const sum = values.reduce((a, b) => a + b, 0);
  return how === "avg" ? sum / values.length : sum;
}

/** Ids of every branch above `level`: pass the result as `expanded` to open a tree to that depth. Level 1 is all collapsed. */
export function expandToLevel<T>(rows: readonly T[], getChildren: (row: T) => readonly T[] | undefined, getRowId: (row: T) => string, level = Infinity) {
  const out: string[] = [];
  const walk = (list: readonly T[], depth: number) => {
    for (const row of list) {
      const kids = getChildren(row);
      if (!kids || depth >= level) continue;
      out.push(getRowId(row));
      walk(kids, depth + 1);
    }
  };
  walk(rows, 1);
  return out;
}

// Everything known about the whole tree, open or not: the leaves under each row, its depth, and the roll-ups.
function surveyTree<T>(rows: readonly T[], columns: readonly TreeTableColumn<T>[], getRowId: (row: T) => string, kidsOf: (row: T) => T[] | undefined) {
  const leaves = new Map<string, string[]>();
  const rollups = new Map<string, (number | null)[]>();
  const branches: string[] = [];
  const stats = { depth: 1, total: 0 };
  const cols = columns.map((c) => (c.rollup && c.value ? c : null));
  const visit = (row: T, level: number): { ids: string[]; values: number[][] } => {
    const id = getRowId(row);
    const kids = kidsOf(row);
    stats.total++;
    stats.depth = Math.max(stats.depth, level);
    if (!kids) {
      const values = cols.map((c) => {
        const v = c?.value?.(row);
        return v == null ? [] : [v];
      });
      leaves.set(id, [id]);
      return { ids: [id], values };
    }
    branches.push(id);
    const ids: string[] = [];
    const values: number[][] = cols.map(() => []);
    for (const kid of kids) {
      const sub = visit(kid, level + 1);
      for (const leaf of sub.ids) ids.push(leaf);
      sub.values.forEach((v, i) => {
        for (const n of v) values[i].push(n);
      });
    }
    leaves.set(id, ids);
    rollups.set(id, cols.map((c, i) => (c ? aggregate(values[i], c.rollup!) : null)));
    return { ids, values };
  };
  const all: string[] = [];
  for (const row of rows) for (const leaf of visit(row, 1).ids) all.push(leaf);
  return { leaves, rollups, branches, depth: stats.depth, total: stats.total, all };
}

/* ------------------------------------------------------------------ */
/* TreeTable                                                           */
/* ------------------------------------------------------------------ */

export type TreeTableProps<T> = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  columns: TreeTableColumn<T>[];
  /** The top-level rows. */
  rows: T[];
  getRowId: (row: T) => string;
  /** A row's children. Return undefined for a leaf; an empty array is an empty branch. */
  getChildren: (row: T) => T[] | undefined;
  /** True for a branch whose children arrive from `loadChildren` the first time it opens. */
  hasChildren?: (row: T) => boolean;
  loadChildren?: (row: T) => Promise<T[]>;
  /** Names a row for its checkbox and chevron. Defaults to the row id. */
  getRowLabel?: (row: T) => string;
  caption: string;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Adds a checkbox column. Selection holds leaf ids; a parent is checked, mixed or empty from its leaves. */
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** The expand-all, collapse-all and level buttons above the table. */
  controls?: boolean;
  /** Opening or closing more rows than this at once is instant. */
  animateLimit?: number;
  size?: "sm" | "md";
  minWidth?: number;
  empty?: React.ReactNode;
};

export function TreeTable<T>({
  columns,
  rows,
  getRowId,
  getChildren,
  hasChildren,
  loadChildren,
  getRowLabel,
  caption,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  selectable = false,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  controls = true,
  animateLimit = 40,
  size = "md",
  minWidth,
  empty = "Nothing here yet",
  className,
  ...rest
}: TreeTableProps<T>) {
  const [expanded, setExpanded] = useControllableState({ value: expandedProp, defaultValue: defaultExpanded, onChange: onExpandedChange });
  const [selected, setSelected] = useControllableState({ value: selectedProp, defaultValue: defaultSelected, onChange: onSelectedChange });
  const [loaded, setLoaded] = useState<Loaded<T>>({});
  const [focusId, setFocusId] = useState<string | null>(null);
  // Rows revealed by the last pointer-driven expand grow in; rows of the last collapse stay mounted while they shrink.
  const [entering, setEntering] = useState<Set<string>>(() => new Set());
  const [leaving, setLeaving] = useState<{ after: string; rows: Flat<T>[] } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const table = useRef<HTMLTableElement>(null);
  const timer = useRef<number>(undefined);
  const latestSelected = useRef(selected);
  const captionId = useId();

  useEffect(() => {
    latestSelected.current = selected;
  }, [selected]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const openSet = useMemo(() => new Set(expanded), [expanded]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const childrenOf = useCallback(
    (row: T): T[] | "loading" | "error" | undefined => {
      const own = getChildren(row);
      if (own) return own;
      if (!hasChildren?.(row)) return undefined;
      return loaded[getRowId(row)] ?? "loading";
    },
    [getChildren, hasChildren, loaded, getRowId],
  );
  const kidsOf = useCallback(
    (row: T) => {
      const kids = childrenOf(row);
      return Array.isArray(kids) ? kids : undefined;
    },
    [childrenOf],
  );

  // The tree as the rows on screen. One flat list is what makes the keyboard model and a 500-row expand cheap.
  const flat = useMemo(() => {
    const out: Flat<T>[] = [];
    const walk = (list: T[], level: number, parent: string | null) => {
      list.forEach((row, i) => {
        const id = getRowId(row);
        const kids = childrenOf(row);
        const branch = kids !== undefined;
        const open = branch && openSet.has(id);
        out.push({ kind: "row", id, row, level, parent, pos: i + 1, size: list.length, branch, open });
        if (!open) return;
        if (kids === "loading" || kids === "error") out.push({ kind: "status", id: `${id}:status`, status: kids, row, level: level + 1, parent: id });
        else if (kids!.length === 0) out.push({ kind: "status", id: `${id}:status`, status: "empty", row, level: level + 1, parent: id });
        else walk(kids!, level + 1, id);
      });
    };
    walk(rows, 1, null);
    return out;
  }, [rows, getRowId, childrenOf, openSet]);

  // Everything known about the whole tree, open or not: leaves under each row, depth, and the roll-ups.
  const tree = useMemo(() => surveyTree(rows, columns, getRowId, kidsOf), [rows, columns, getRowId, kidsOf]);

  const stateOf = (ids: string[]): Tri => {
    let on = 0;
    for (const id of ids) if (selectedSet.has(id)) on++;
    return ids.length > 0 && on === ids.length ? "all" : on > 0 ? "some" : "none";
  };
  const toggleSelect = (ids: string[]) => {
    const next = new Set(selected);
    if (stateOf(ids) === "all") ids.forEach((id) => next.delete(id));
    else ids.forEach((id) => next.add(id));
    // Keep selection in tree order so it diffs cleanly.
    setSelected(tree.all.filter((id) => next.has(id)).concat(selected.filter((id) => next.has(id) && !tree.leaves.has(id))));
  };

  const load = (row: T) => {
    const id = getRowId(row);
    if (!loadChildren) return;
    setLoaded((l) => ({ ...l, [id]: "loading" }));
    loadChildren(row).then(
      (kids) => {
        setLoaded((l) => ({ ...l, [id]: kids }));
        // A selected branch hands its selection down to the children that just arrived.
        if (latestSelected.current.includes(id)) setSelected([...latestSelected.current.filter((s) => s !== id), ...kids.map(getRowId)]);
        if (kids.length <= animateLimit) setEntering(new Set(kids.map(getRowId)));
      },
      () => setLoaded((l) => ({ ...l, [id]: "error" })),
    );
  };

  // The rows a branch would reveal, or does reveal, given what is open now.
  const descendants = (id: string) => {
    const start = flat.findIndex((f) => f.id === id);
    const level = flat[start]?.level ?? 0;
    const out: Flat<T>[] = [];
    for (let i = start + 1; i < flat.length && flat[i].level > level; i++) out.push(flat[i]);
    return out;
  };

  const settle = () => {
    window.clearTimeout(timer.current);
    setLeaving(null);
  };

  const setOpen = (item: Extract<Flat<T>, { kind: "row" }>, open: boolean, animate: boolean) => {
    if (!item.branch || item.open === open) return;
    settle();
    if (open) {
      const kids = childrenOf(item.row);
      if (kids === "loading" && loaded[item.id] === undefined) load(item.row);
      // Count what will appear: this branch's rows, plus those of any descendants already marked open.
      const reveal: string[] = [];
      const walk = (list: T[]) => {
        for (const row of list) {
          const id = getRowId(row);
          reveal.push(id);
          const sub = kidsOf(row);
          if (sub && openSet.has(id)) walk(sub);
        }
      };
      if (Array.isArray(kids)) walk(kids);
      setEntering(animate && reveal.length <= animateLimit ? new Set(reveal) : new Set());
      setExpanded([...expanded, item.id]);
    } else {
      const going = descendants(item.id);
      setEntering(new Set());
      if (animate && going.length > 0 && going.length <= animateLimit) {
        setLeaving({ after: item.id, rows: going });
        timer.current = window.setTimeout(() => setLeaving(null), 160);
      }
      setExpanded(expanded.filter((e) => e !== item.id));
    }
  };

  const setLevel = (level: number) => {
    settle();
    setEntering(new Set());
    setExpanded(expandToLevel(rows, kidsOf, getRowId, level));
  };

  const rowItems = flat.filter((f): f is Extract<Flat<T>, { kind: "row" }> => f.kind === "row");
  const tabStop = focusId && rowItems.some((r) => r.id === focusId) ? focusId : (rowItems[0]?.id ?? null);
  const focusRow = (id: string | null | undefined) => {
    if (id) table.current?.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(id)}"]`)?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTableSectionElement>) => {
    const tr = (e.target as HTMLElement).closest<HTMLElement>("tr[data-id]");
    // Keys belong to the row; a control inside it (retry, a link) keeps its own.
    if (!tr || e.target !== tr) return;
    const i = rowItems.findIndex((r) => r.id === tr.dataset.id);
    const item = rowItems[i];
    if (!item) return;
    switch (e.key) {
      case "ArrowDown":
        focusRow(rowItems[i + 1]?.id);
        break;
      case "ArrowUp":
        focusRow(rowItems[i - 1]?.id);
        break;
      case "Home":
        focusRow(rowItems[0]?.id);
        break;
      case "End":
        focusRow(rowItems.at(-1)?.id);
        break;
      case "ArrowRight":
        if (item.branch && !item.open) setOpen(item, true, false);
        else if (item.open && rowItems[i + 1]?.parent === item.id) focusRow(rowItems[i + 1].id);
        break;
      case "ArrowLeft":
        if (item.open) setOpen(item, false, false);
        else focusRow(item.parent);
        break;
      case "Enter":
        if (!item.branch) return;
        setOpen(item, !item.open, false);
        break;
      case " ":
        if (!selectable) return;
        toggleSelect(tree.leaves.get(item.id) ?? [item.id]);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  // Rows on their way out are spliced back in after their parent until they finish shrinking.
  const rendered = useMemo(() => {
    if (!leaving) return flat;
    const at = flat.findIndex((f) => f.id === leaving.after);
    if (at < 0) return flat;
    return [...flat.slice(0, at + 1), ...leaving.rows, ...flat.slice(at + 1)];
  }, [flat, leaving]);
  const leavingIds = useMemo(() => new Set(leaving?.rows.map((r) => r.id)), [leaving]);

  const flexible = columns.some((c) => c.width != null);
  const h = size === "sm" ? "h-8" : "h-10";
  const span = columns.length + (selectable ? 1 : 0);
  const allState = stateOf(tree.all);
  const nameOf = (row: T) => (getRowLabel ? getRowLabel(row) : getRowId(row));
  // The box every cell's content sits in: its height is what animates, since a table row's can't.
  const box = cn(
    "flex min-w-0 items-center overflow-hidden",
    h,
    "transition-[height,opacity] duration-150 ease-out-expo motion-reduce:transition-none",
    "in-data-enter:starting:h-0 in-data-enter:starting:opacity-0 in-data-leave:h-0 in-data-leave:opacity-0",
  );
  const levels = Math.min(tree.depth, 5);

  return (
    <div data-size={size} data-scrolled={scrolled || undefined} className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-frame", className)} {...rest}>
      {controls && (
        <div role="toolbar" aria-label="Expand and collapse" className="flex h-9 shrink-0 items-center gap-0.5 border-b border-line px-1.5">
          <button type="button" className={tool} disabled={tree.branches.length === 0 || tree.branches.every((id) => openSet.has(id))} onClick={() => setLevel(Infinity)}>
            Expand all
          </button>
          <button type="button" className={tool} disabled={expanded.length === 0} onClick={() => setLevel(1)}>
            Collapse all
          </button>
          {levels > 1 && (
            <span role="group" aria-label="Collapse to level" className="ml-1.5 flex items-center gap-0.5 border-l border-line pl-2.5">
              <span aria-hidden className="pr-1 text-[12px] text-fg-4">
                Level
              </span>
              {Array.from({ length: levels }, (_, i) => (
                <button key={i} type="button" aria-label={`Show ${i + 1} ${i === 0 ? "level" : "levels"}`} className={cn(tool, "w-6 px-0 tabular")} onClick={() => setLevel(i + 1)}>
                  {i + 1}
                </button>
              ))}
            </span>
          )}
          <span className="ml-auto pr-1.5 text-[12px] text-fg-4 tabular max-sm:hidden">
            {rowItems.length} of {tree.total} rows
          </span>
        </div>
      )}
      <div onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)} className="max-h-[inherit] min-h-0 flex-1 overflow-auto overscroll-contain">
        <table
          ref={table}
          role="treegrid"
          aria-labelledby={captionId}
          aria-multiselectable={selectable || undefined}
          style={{ minWidth }}
          className="w-full border-separate border-spacing-0 text-[13px]"
        >
          <caption id={captionId} className="sr-only">
            {caption}
          </caption>
          <colgroup>
            {selectable && <col style={{ width: 40 }} />}
            {columns.map((c) => (
              <col key={c.key} style={c.width != null ? { width: c.width } : undefined} />
            ))}
          </colgroup>
          <thead>
            <tr role="row">
              {selectable && (
                <th role="columnheader" scope="col" className={cn(head, "p-0", size === "sm" ? "h-8" : "h-9")}>
                  <span className="flex w-10 justify-center">
                    <Box state={allState} label="Select all rows" disabled={tree.all.length === 0} onToggle={() => toggleSelect(tree.all)} tabbable />
                  </span>
                </th>
              )}
              {columns.map((col) => (
                <th key={col.key} role="columnheader" scope="col" className={cn(head, "px-3", size === "sm" ? "h-8" : "h-9", col.numeric ? "text-right" : "text-left")}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody onKeyDown={onKeyDown}>
            {rendered.map((item) => {
              const going = leavingIds.has(item.id);
              if (item.kind === "status") {
                return (
                  <tr key={item.id} role="row" aria-level={item.level} data-leave={going || undefined} inert={going} className="group/row">
                    <td role="gridcell" colSpan={span} className="border-b border-line p-0">
                      <div className={cn(box, "gap-2 pr-3 text-[12.5px] text-fg-3")} style={{ paddingLeft: 12 + (selectable ? 40 : 0) + (item.level - 1) * INDENT + 24 }}>
                        {item.status === "loading" && (
                          <>
                            <Loader size={14} className="motion-safe:animate-spin-slow" />
                            <span role="status">Loading parts</span>
                          </>
                        )}
                        {item.status === "empty" && "No rows under this one"}
                        {item.status === "error" && (
                          <>
                            <span className="text-danger">Couldn’t load these rows.</span>
                            <button type="button" onClick={() => load(item.row)} className={cn("rounded-md px-1.5 py-0.5 font-medium text-fg underline decoration-fg-4 underline-offset-2 hover:decoration-fg", focusRing)}>
                              Try again
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              }
              const { row, id } = item;
              const leafIds = tree.leaves.get(id) ?? [id];
              const sel = selectable ? stateOf(leafIds) : "none";
              const rolled = item.branch ? tree.rollups.get(id) : undefined;
              const busy = item.open && childrenOf(row) === "loading";
              return (
                <tr
                  key={id}
                  role="row"
                  data-id={id}
                  data-enter={entering.has(id) || undefined}
                  data-leave={going || undefined}
                  data-selected={sel === "all" || undefined}
                  inert={going}
                  tabIndex={going ? undefined : id === tabStop ? 0 : -1}
                  aria-level={item.level}
                  aria-posinset={item.pos}
                  aria-setsize={item.size}
                  aria-expanded={item.branch ? item.open : undefined}
                  aria-selected={selectable ? sel === "all" : undefined}
                  aria-busy={busy || undefined}
                  onFocus={(e) => {
                    if (e.target === e.currentTarget && focusId !== id) setFocusId(id);
                  }}
                  className={cn(
                    "group/row transition-colors duration-150 hover:bg-hover data-selected:bg-hover",
                    "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
                  )}
                >
                  {selectable && (
                    <td role="gridcell" className="border-b border-line p-0 group-last/row:border-b-0">
                      <div className={cn(box, "w-10 justify-center")}>
                        <Box
                          state={sel}
                          label={`Select ${nameOf(row)}`}
                          onToggle={(el) => {
                            toggleSelect(leafIds);
                            // Focus goes to the row, so the arrows and Space carry on from where the pointer was.
                            el.closest("tr")?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
                          }}
                        />
                      </div>
                    </td>
                  )}
                  {columns.map((col, c) => {
                    const first = c === 0;
                    const roll = rolled?.[c];
                    const content =
                      rolled && col.rollup && col.value ? (
                        // A value the row doesn't own: quieter than the leaves it summarizes.
                        <span className="text-fg-3">{roll == null ? "—" : col.format ? col.format(roll) : roll}</span>
                      ) : col.cell ? (
                        col.cell(row)
                      ) : col.value && col.format ? (
                        (() => {
                          const v = col.value(row);
                          return v == null ? <span className="text-fg-4">—</span> : col.format(v);
                        })()
                      ) : (
                        String((row as Record<string, unknown>)[col.key] ?? "")
                      );
                    const Cell = first ? "th" : "td";
                    return (
                      <Cell
                        key={col.key}
                        role={first ? "rowheader" : "gridcell"}
                        scope={first ? "row" : undefined}
                        className={cn(
                          "border-b border-line px-3 font-normal text-fg group-last/row:border-b-0",
                          col.numeric ? "text-right tabular" : "text-left",
                          // A column with no width of its own takes what is left and truncates, instead of pushing the table wider.
                          flexible && col.width == null && "max-w-0",
                          !first && col.className,
                        )}
                      >
                        {first ? (
                          <div className={cn(box, "gap-1")} style={{ paddingLeft: (item.level - 1) * INDENT }}>
                            {item.branch ? (
                              <button
                                type="button"
                                tabIndex={-1}
                                aria-label={`${item.open ? "Collapse" : "Expand"} ${nameOf(row)}`}
                                onClick={(e) => {
                                  setOpen(item, !item.open, e.detail > 0);
                                  e.currentTarget.closest("tr")?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
                                }}
                                className="group/toggle relative grid size-5 shrink-0 place-items-center rounded-md text-fg-3 outline-none transition-[background-color,color,scale] duration-150 hover:bg-fg/5 hover:text-fg active:scale-[0.9] after:absolute after:-inset-2.5 after:content-['']"
                              >
                                <ChevronRight size={14} className={cn("transition-transform duration-150 ease-out-expo motion-reduce:transition-none", item.open && "rotate-90")} />
                              </button>
                            ) : (
                              <span aria-hidden className="size-5 shrink-0" />
                            )}
                            <span className={cn("min-w-0 flex-1 truncate", col.className)}>{content}</span>
                          </div>
                        ) : (
                          <div className={cn(box, col.numeric && "justify-end whitespace-nowrap")}>
                            <span className="min-w-0 truncate">{content}</span>
                          </div>
                        )}
                      </Cell>
                    );
                  })}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr role="row">
                <td role="gridcell" colSpan={span} className="h-32 px-4 text-center text-[13px] text-fg-3">
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const head = cn(
  "sticky top-0 z-(--z-sticky) whitespace-nowrap border-b border-line bg-frame text-[12px] font-medium text-fg-3",
  "before:pointer-events-none before:absolute before:inset-x-0 before:top-full before:h-2 before:bg-linear-to-b before:from-overlay before:to-transparent before:opacity-0 before:transition-opacity before:duration-200 before:content-[''] in-data-scrolled:before:opacity-40",
);
const tool = cn(
  "relative inline-flex h-6 shrink-0 select-none items-center justify-center rounded-md px-1.5 text-[12px] text-fg-2",
  "transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:text-fg-4",
  "before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
  focusRing,
  "focus-visible:outline-offset-0",
);

/* ------------------------------------------------------------------ */
/* The checkbox                                                        */
/* ------------------------------------------------------------------ */

function Box({ state, label, onToggle, disabled, tabbable = false }: { state: Tri; label: string; onToggle: (el: HTMLButtonElement) => void; disabled?: boolean; tabbable?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === "all" ? true : state === "some" ? "mixed" : false}
      aria-label={label}
      disabled={disabled}
      // Row boxes are reached with Space on the row; only select-all takes a tab stop of its own.
      tabIndex={tabbable ? 0 : -1}
      onClick={(e) => onToggle(e.currentTarget)}
      className={cn(
        "relative grid size-4 shrink-0 place-items-center rounded-[3px] border",
        "transition-[background-color,border-color,scale] duration-150 ease-out-expo motion-safe:active:scale-[0.86] disabled:opacity-40 motion-reduce:transition-none",
        "after:absolute after:-inset-3 after:content-['']",
        focusRing,
        state === "none" ? "border-fg-4 bg-raised hover:border-fg-3" : "border-fg bg-fg text-frame",
      )}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="pointer-events-none size-full">
        <path
          d="M3.75 8.25 6.75 11.25 12.25 4.75"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={state === "all" ? 0 : 1}
          opacity={state === "all" ? 1 : 0}
          className="transition-[stroke-dashoffset] duration-150 ease-out-expo motion-reduce:transition-none"
        />
        <path d="M4.5 8h7" opacity={state === "some" ? 1 : 0} className="transition-opacity duration-100" />
      </svg>
    </button>
  );
}
