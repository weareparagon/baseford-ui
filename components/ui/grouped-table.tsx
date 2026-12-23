"use client";
import { Menu } from "@base-ui/react/menu";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Check, ChevronDown, ChevronRight } from "@/lib/icons";
import { useControllableState } from "@/lib/use-controllable-state";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type GroupedSortDirection = "asc" | "desc";
export type GroupedSort = { column: string; direction: GroupedSortDirection } | null;
type SortValue = string | number | boolean | Date | null | undefined;

export type GroupedAggregate<T> = "sum" | "avg" | "min" | "max" | "count" | ((rows: T[]) => React.ReactNode);

export type GroupedColumn<T> = {
  /** Unique per table. Also the default field read from each row. */
  key: string;
  header: React.ReactNode;
  /** Plain words for the group-by menu and announcements when `header` isn't a string. */
  label?: string;
  cell?: (row: T) => React.ReactNode;
  /** Right-aligned, tabular figures, and sorts high-to-low first. */
  numeric?: boolean;
  width?: number | string;
  className?: string;
  sortable?: boolean;
  /** What the column sorts by, when it differs from what it shows. */
  sortValue?: (row: T) => SortValue;
  /** The number behind the cell, for the built-in aggregates. Defaults to `Number(row[key])`. */
  value?: (row: T) => number | null | undefined;
  /** Shown in each group header and in the totals footer. A function renders anything from the group's rows. */
  aggregate?: GroupedAggregate<T>;
  /** Formats an aggregated number. */
  format?: (value: number) => React.ReactNode;
  /** Offer this column in the group-by menu. */
  groupable?: boolean;
  /** The group a row falls in. Defaults to `String(row[key])`. */
  groupValue?: (row: T) => string;
  /** How a group's value reads in its header. Defaults to the value itself. */
  groupLabel?: (value: string, rows: T[]) => React.ReactNode;
};

export type GroupedTableGroup<T> = { key: string; value: string; rows: T[]; aggregates: Map<string, number | null> };

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const isEmpty = (v: SortValue) => v == null || v === "" || (typeof v === "number" && Number.isNaN(v));
const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

function compare(a: SortValue, b: SortValue) {
  const x = a instanceof Date ? a.getTime() : a;
  const y = b instanceof Date ? b.getTime() : b;
  if (typeof x === "number" && typeof y === "number") return x - y;
  if (typeof x === "boolean" && typeof y === "boolean") return Number(x) - Number(y);
  return collator.compare(String(x), String(y));
}

const field = <T,>(row: T, key: string) => (row as Record<string, unknown>)[key];
const numberOf = <T,>(row: T, col: GroupedColumn<T>) => {
  const v = col.value ? col.value(row) : Number(field(row, col.key));
  return v == null || Number.isNaN(v) ? null : v;
};

function reduce<T>(rows: T[], col: GroupedColumn<T>): number | null {
  if (!col.aggregate || typeof col.aggregate === "function") return null;
  if (col.aggregate === "count") return rows.length;
  const values = rows.map((r) => numberOf(r, col)).filter((v): v is number => v != null);
  if (!values.length) return null;
  if (col.aggregate === "min") return Math.min(...values);
  if (col.aggregate === "max") return Math.max(...values);
  const sum = values.reduce((a, b) => a + b, 0);
  return col.aggregate === "avg" ? sum / values.length : sum;
}

/**
 * Rows sorted, split into groups, and the groups put in order. One sort does both jobs:
 * rows sort inside their group, and groups order by the grouped column's own value, or by their
 * aggregate for the sorted column when it has one. Empty values always sink.
 */
export function useGroupedRows<T>(rows: readonly T[], columns: readonly GroupedColumn<T>[], groupBy: string | null, sort: GroupedSort) {
  return useMemo(() => {
    const sortCol = sort ? columns.find((c) => c.key === sort.column) : undefined;
    const sign = sort?.direction === "desc" ? -1 : 1;
    const read = (row: T): SortValue => (sortCol!.sortValue ? sortCol!.sortValue(row) : (field(row, sortCol!.key) as SortValue));
    const sorted = sortCol
      ? rows
          .map((row, index) => ({ row, index, v: read(row) }))
          .sort((a, b) => {
            const ea = isEmpty(a.v);
            const eb = isEmpty(b.v);
            if (ea || eb) return ea === eb ? a.index - b.index : ea ? 1 : -1;
            return compare(a.v, b.v) * sign || a.index - b.index;
          })
          .map((e) => e.row)
      : rows.slice();

    const groupCol = groupBy ? columns.find((c) => c.key === groupBy) : undefined;
    const aggregatesOf = (list: T[]) => new Map(columns.filter((c) => c.aggregate).map((c) => [c.key, reduce(list, c)]));
    if (!groupCol) return { groups: [{ key: "", value: "", rows: sorted, aggregates: aggregatesOf(sorted) }] as GroupedTableGroup<T>[], totals: aggregatesOf(sorted) };

    const byValue = new Map<string, T[]>();
    for (const row of sorted) {
      const value = groupCol.groupValue ? groupCol.groupValue(row) : String(field(row, groupCol.key) ?? "");
      const list = byValue.get(value);
      if (list) list.push(row);
      else byValue.set(value, [row]);
    }
    const groups: GroupedTableGroup<T>[] = [...byValue].map(([value, list]) => ({ key: `${groupCol.key}:${value}`, value, rows: list, aggregates: aggregatesOf(list) }));
    const byAggregate = sortCol && sortCol.key !== groupCol.key && sortCol.aggregate && typeof sortCol.aggregate !== "function" ? sortCol.key : null;
    groups.sort((a, b) => {
      if (byAggregate) {
        const x = a.aggregates.get(byAggregate) ?? null;
        const y = b.aggregates.get(byAggregate) ?? null;
        if (x == null || y == null) return x === y ? 0 : x == null ? 1 : -1;
        if (x !== y) return (x - y) * sign;
      }
      if (a.value === "" || b.value === "") return a.value === b.value ? 0 : a.value === "" ? 1 : -1;
      return collator.compare(a.value, b.value) * (sortCol?.key === groupCol.key ? sign : 1);
    });
    return { groups, totals: aggregatesOf(sorted) };
  }, [rows, columns, groupBy, sort]);
}

/* ------------------------------------------------------------------ */
/* Remembered state                                                    */
/* ------------------------------------------------------------------ */

type Stored = { groupBy?: string | null; collapsed?: string[] };
const storeListeners = new Set<() => void>();
const subscribeStore = (cb: () => void) => {
  storeListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    storeListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};

// What the table last looked like, kept in localStorage under `storageKey`. Read after hydration, so the server and
// first client render agree, and safe where storage is blocked.
function useStored(storageKey: string | undefined) {
  const raw = useSyncExternalStore(
    subscribeStore,
    () => {
      if (!storageKey) return null;
      try {
        return window.localStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const stored = useMemo<Stored>(() => {
    try {
      return raw ? (JSON.parse(raw) as Stored) : {};
    } catch {
      return {};
    }
  }, [raw]);
  const write = useCallback(
    (patch: Stored) => {
      if (!storageKey) return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify({ ...stored, ...patch }));
      } catch {
        // Storage is full or blocked: the table still works, it just won't remember.
      }
      storeListeners.forEach((l) => l());
    },
    [storageKey, stored],
  );
  return [stored, write] as const;
}

/* ------------------------------------------------------------------ */
/* GroupedTable                                                        */
/* ------------------------------------------------------------------ */

export type GroupedTableProps<T> = Omit<React.ComponentProps<"div">, "children" | "defaultValue"> & {
  columns: GroupedColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  caption: string;
  /** The key of the column rows are grouped by, or null for a flat table. */
  groupBy?: string | null;
  defaultGroupBy?: string | null;
  onGroupByChange?: (key: string | null) => void;
  /** Collapsed groups as "column:value" keys, so each grouping remembers its own. */
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (keys: string[]) => void;
  /** Remember the grouping and the collapsed groups in localStorage under this key. */
  storageKey?: string;
  sort?: GroupedSort;
  defaultSort?: GroupedSort;
  onSortChange?: (sort: GroupedSort) => void;
  /** The grouped column is already in every header, so it leaves the table. Set false to keep it. */
  hideGroupedColumn?: boolean;
  /** The footer with an aggregate over every row. Defaults to on when any column aggregates. */
  totals?: boolean;
  /** The group-by menu and the expand and collapse buttons. */
  controls?: boolean;
  /** For counts: { one: "request", other: "requests" }. */
  noun?: { one: string; other: string };
  /** What a group with no value is called. */
  emptyGroupLabel?: string;
  /** Opening or closing a group with more rows than this is instant. */
  animateLimit?: number;
  size?: "sm" | "md";
  minWidth?: number;
  empty?: React.ReactNode;
};

export function GroupedTable<T>({
  columns,
  rows,
  getRowId,
  caption,
  groupBy: groupByProp,
  defaultGroupBy = null,
  onGroupByChange,
  collapsed: collapsedProp,
  defaultCollapsed = [],
  onCollapsedChange,
  storageKey,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  hideGroupedColumn = true,
  totals: totalsProp,
  controls = true,
  noun = { one: "row", other: "rows" },
  emptyGroupLabel = "None",
  animateLimit = 40,
  size = "md",
  minWidth,
  empty = "Nothing here yet",
  className,
  ...rest
}: GroupedTableProps<T>) {
  const [stored, writeStored] = useStored(storageKey);
  const [groupByInner, setGroupByInner] = useControllableState<string | null>({ value: groupByProp, defaultValue: defaultGroupBy, onChange: onGroupByChange });
  const [collapsedInner, setCollapsedInner] = useControllableState({ value: collapsedProp, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  const [sort, setSort] = useControllableState<GroupedSort>({ value: sortProp, defaultValue: defaultSort, onChange: onSortChange });
  // Props win; then what was remembered; then the defaults.
  const groupByWanted = groupByProp !== undefined ? groupByProp : stored.groupBy !== undefined ? stored.groupBy : groupByInner;
  const groupBy = groupByWanted && columns.some((c) => c.key === groupByWanted) ? groupByWanted : null;
  const collapsed = collapsedProp ?? stored.collapsed ?? collapsedInner;
  const collapsedSet = useMemo(() => new Set(collapsed), [collapsed]);

  // The group opening (rows grow in) or closing (rows stay mounted while they shrink).
  const [moving, setMoving] = useState<{ key: string; to: "open" | "closed" } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const timer = useRef<number>(undefined);
  const root = useRef<HTMLDivElement>(null);
  const captionId = useId();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const { groups, totals } = useGroupedRows(rows, columns, groupBy, sort);
  const shown = columns.filter((c) => !(hideGroupedColumn && groupBy && c.key === groupBy));
  const groupCol = columns.find((c) => c.key === groupBy);
  const groupable = columns.filter((c) => c.groupable);
  const hasAggregates = shown.some((c) => c.aggregate);
  const showTotals = (totalsProp ?? hasAggregates) && rows.length > 0;
  // The label cell of a header or footer row spans up to the first column that has something to say.
  const firstAggregate = shown.findIndex((c, i) => i > 0 && c.aggregate);
  const lead = firstAggregate < 0 ? shown.length : firstAggregate;
  const nameOf = (c: GroupedColumn<T>) => c.label ?? (typeof c.header === "string" ? c.header : c.key);
  const count = (n: number) => `${n} ${n === 1 ? noun.one : noun.other}`;

  const setGroupBy = (key: string | null) => {
    window.clearTimeout(timer.current);
    setMoving(null);
    setGroupByInner(key);
    writeStored({ groupBy: key });
    const col = columns.find((c) => c.key === key);
    setAnnouncement(col ? `Grouped by ${nameOf(col)}` : "Grouping removed");
  };
  const setCollapsed = (next: string[]) => {
    setCollapsedInner(next);
    writeStored({ collapsed: next });
  };
  const toggle = (group: GroupedTableGroup<T>, open: boolean, animate: boolean) => {
    if (collapsedSet.has(group.key) !== open) return;
    window.clearTimeout(timer.current);
    if (animate && group.rows.length <= animateLimit) {
      setMoving({ key: group.key, to: open ? "open" : "closed" });
      timer.current = window.setTimeout(() => setMoving(null), 170);
    } else setMoving(null);
    setCollapsed(open ? collapsed.filter((k) => k !== group.key) : [...collapsed, group.key]);
  };
  const setAll = (open: boolean) => {
    window.clearTimeout(timer.current);
    setMoving(null);
    const mine = new Set(groups.map((g) => g.key));
    const others = collapsed.filter((k) => !mine.has(k));
    setCollapsed(open ? others : [...others, ...mine]);
  };

  const press = (col: GroupedColumn<T>) => {
    const first: GroupedSortDirection = col.numeric ? "desc" : "asc";
    const next: GroupedSort = !sort || sort.column !== col.key ? { column: col.key, direction: first } : sort.direction === first ? { column: col.key, direction: first === "asc" ? "desc" : "asc" } : null;
    setSort(next);
    const byTotal = next && groupBy && col.aggregate && typeof col.aggregate !== "function";
    setAnnouncement(next ? `Sorted by ${nameOf(col)}, ${next.direction === "asc" ? "ascending" : "descending"}${byTotal ? ", groups ordered to match" : ""}` : "Sort cleared");
  };

  const aggregateCell = (col: GroupedColumn<T>, list: T[], values: Map<string, number | null>) => {
    if (!col.aggregate) return null;
    if (typeof col.aggregate === "function") return col.aggregate(list);
    const v = values.get(col.key);
    return v == null ? <span className="text-fg-4">—</span> : col.format ? col.format(v) : v;
  };

  const flexible = shown.some((c) => c.width != null);
  const h = size === "sm" ? "h-8" : "h-10";
  const headH = size === "sm" ? "h-8" : "h-9";
  const anyCollapsed = groups.some((g) => collapsedSet.has(g.key));
  const anyOpen = groups.some((g) => !collapsedSet.has(g.key));
  // The box each cell's content sits in. Its height is what animates when a group folds, since a row's can't.
  const box = cn(
    "flex min-w-0 items-center overflow-hidden",
    h,
    "transition-[height,opacity] duration-150 ease-out-expo motion-reduce:transition-none",
    "in-data-enter:starting:h-0 in-data-enter:starting:opacity-0 in-data-leave:h-0 in-data-leave:opacity-0",
  );

  return (
    <div ref={root} data-size={size} data-grouped={groupBy ? "" : undefined} data-scrolled={scrolled || undefined} className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-frame", className)} {...rest}>
      {controls && (
        <div className="flex h-10 shrink-0 items-center gap-1 border-b border-line px-1.5">
          {groupable.length > 0 && (
            <Menu.Root>
              <Menu.Trigger
                className={cn(
                  "group/btn relative inline-flex h-7 min-w-0 select-none items-center gap-1.5 rounded-md border border-line-2 bg-raised pl-2 pr-1.5 text-[12.5px] shadow-[var(--shadow)]",
                  "transition-[background-color,border-color,scale] duration-150 hover:border-fg-4 hover:bg-hover active:scale-[0.97] data-popup-open:border-fg-4 data-popup-open:bg-hover",
                  "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
                  focusRing,
                )}
              >
                <span className="shrink-0 text-fg-3">Group by</span>
                <span className="min-w-0 truncate font-medium text-fg">{groupCol ? nameOf(groupCol) : "None"}</span>
                <ChevronDown size={12} className="shrink-0 text-fg-4" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown)">
                  <Menu.Popup
                    className={cn(
                      "max-h-(--available-height) min-w-44 overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                      "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out-expo data-starting-style:scale-96 data-starting-style:opacity-0",
                      "data-ending-style:opacity-0 data-ending-style:duration-100 data-instant:duration-0 motion-reduce:data-starting-style:scale-100",
                    )}
                  >
                    <Menu.RadioGroup value={groupBy ?? ""} onValueChange={(v) => setGroupBy(v ? String(v) : null)}>
                      {[{ key: "", name: "None" }, ...groupable.map((c) => ({ key: c.key, name: nameOf(c) }))].map((o) => (
                        <Menu.RadioItem
                          key={o.key}
                          value={o.key}
                          closeOnClick
                          className="flex h-8 cursor-default select-none items-center gap-2 rounded-lg pl-2 pr-3 text-[13px] outline-none transition-colors duration-100 data-highlighted:bg-hover"
                        >
                          <span className="grid size-4 shrink-0 place-items-center">
                            <Menu.RadioItemIndicator>
                              <Check size={14} />
                            </Menu.RadioItemIndicator>
                          </span>
                          <span className={cn("min-w-0 flex-1 truncate", o.key === "" && "text-fg-2")}>{o.name}</span>
                        </Menu.RadioItem>
                      ))}
                    </Menu.RadioGroup>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          )}
          {groupBy && (
            <>
              <button type="button" className={tool} disabled={!anyCollapsed} onClick={() => setAll(true)}>
                Expand all
              </button>
              <button type="button" className={tool} disabled={!anyOpen} onClick={() => setAll(false)}>
                Collapse all
              </button>
            </>
          )}
          <span className="ml-auto truncate pr-1.5 text-[12px] text-fg-4 tabular max-sm:hidden">
            {count(rows.length)}
            {groupBy ? ` in ${groups.length} ${groups.length === 1 ? "group" : "groups"}` : ""}
          </span>
        </div>
      )}

      <div onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)} className="max-h-[inherit] min-h-0 flex-1 overflow-auto overscroll-contain">
        <table aria-labelledby={captionId} style={{ minWidth }} className="w-full border-separate border-spacing-0 text-[13px]">
          <caption id={captionId} className="sr-only">
            {caption}
            {groupCol ? `, grouped by ${nameOf(groupCol)}` : ""}
          </caption>
          <colgroup>
            {shown.map((c) => (
              <col key={c.key} style={c.width != null ? { width: c.width } : undefined} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {shown.map((col, i) => {
                const active = sort?.column === col.key;
                const first: GroupedSortDirection = col.numeric ? "desc" : "asc";
                const pointing = active ? sort!.direction : first;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={active ? (sort!.direction === "asc" ? "ascending" : "descending") : undefined}
                    className={cn(
                      "sticky top-0 z-(--z-sticky) whitespace-nowrap border-b border-line bg-frame p-0 font-medium",
                      "before:pointer-events-none before:absolute before:inset-x-0 before:top-full before:h-2 before:bg-linear-to-b before:from-overlay before:to-transparent before:opacity-0 before:transition-opacity before:duration-200 before:content-[''] in-data-scrolled:before:opacity-40",
                      col.numeric ? "text-right" : "text-left",
                    )}
                  >
                    {col.sortable === false ? (
                      <span className={cn("flex items-center px-3 text-[12px] text-fg-3", headH, col.numeric && "justify-end", i === 0 && groupBy && "pl-9")}>{col.header}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => press(col)}
                        data-active={active || undefined}
                        className={cn(
                          "group/sort relative flex w-full select-none items-center gap-1 px-3 text-[12px] text-fg-3 outline-none transition-colors duration-150 hover:text-fg-2 data-active:text-fg",
                          headH,
                          col.numeric && "justify-end",
                          i === 0 && groupBy && "pl-9",
                        )}
                      >
                        <span
                          className={cn(
                            "-mx-1.5 flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 transition-transform duration-100 ease-out group-active/sort:scale-[0.97]",
                            "group-focus-visible/sort:outline-solid group-focus-visible/sort:outline-1 group-focus-visible/sort:outline-offset-1 group-focus-visible/sort:outline-fg-3",
                            col.numeric && "flex-row-reverse",
                          )}
                        >
                          <span className="truncate">{col.header}</span>
                          <span
                            aria-hidden
                            className={cn(
                              "grid size-3.5 shrink-0 place-items-center transition-[opacity,color] duration-150",
                              active ? "text-fg-2 opacity-100" : "text-fg-4 opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100 pointer-coarse:opacity-100",
                            )}
                          >
                            {/* Up is ascending; flipping direction turns the same arrow over. */}
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 16 16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={1.6}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className={cn("transition-transform duration-150 ease-out-expo motion-reduce:transition-none", pointing === "desc" && "rotate-180")}
                            >
                              <path d="M8 13V3M4 7l4-4 4 4" />
                            </svg>
                          </span>
                        </span>
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          {groups.map((group) => {
            const open = !collapsedSet.has(group.key);
            const mine = moving?.key === group.key ? moving.to : null;
            const label = group.value === "" ? <span className="text-fg-3">{emptyGroupLabel}</span> : groupCol?.groupLabel ? groupCol.groupLabel(group.value, group.rows) : group.value;
            const bodyId = `${captionId}-${group.key}`;
            return (
              <tbody key={group.key || "all"} id={bodyId} data-state={open ? "open" : "closed"} data-enter={mine === "open" || undefined} data-leave={mine === "closed" || undefined} className="group/body">
                {groupBy && (
                  <tr>
                    <th
                      scope="rowgroup"
                      colSpan={lead}
                      className={cn("sticky z-[5] border-b border-line bg-raised p-0 text-left font-normal", size === "sm" ? "top-8" : "top-9")}
                    >
                      <button
                        type="button"
                        data-group-toggle=""
                        aria-expanded={open}
                        aria-controls={bodyId}
                        onClick={(e) => toggle(group, !open, e.detail > 0)}
                        onKeyDown={(e) => {
                          // Right opens and Left closes, as in a tree; Up and Down step between group headers.
                          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                            e.preventDefault();
                            toggle(group, e.key === "ArrowRight", false);
                          } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                            const all = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-group-toggle]") ?? []);
                            const next = all[all.indexOf(e.currentTarget) + (e.key === "ArrowDown" ? 1 : -1)];
                            if (!next) return;
                            e.preventDefault();
                            next.focus();
                          }
                        }}
                        className={cn(
                          "group/toggle flex w-full min-w-0 select-none items-center gap-1.5 pl-2 pr-3 text-left outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-fg-3",
                          size === "sm" ? "h-8" : "h-9",
                        )}
                      >
                        <span className="grid size-5 shrink-0 place-items-center rounded-md text-fg-3 transition-[background-color,color,scale] duration-150 group-hover/toggle:bg-fg/5 group-hover/toggle:text-fg group-active/toggle:scale-[0.9]">
                          <ChevronRight size={14} className="transition-transform duration-150 ease-out-expo group-aria-expanded/toggle:rotate-90 motion-reduce:transition-none" />
                        </span>
                        <span className="min-w-0 truncate text-[13px] font-medium text-fg">{label}</span>
                        <span className="shrink-0 text-[12px] text-fg-4 tabular">
                          {group.rows.length}
                          <span className="sr-only"> {group.rows.length === 1 ? noun.one : noun.other}</span>
                        </span>
                      </button>
                    </th>
                    {shown.slice(lead).map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "sticky z-[5] whitespace-nowrap border-b border-line bg-raised px-3 text-[12.5px] font-medium text-fg",
                          size === "sm" ? "top-8" : "top-9",
                          col.numeric ? "whitespace-nowrap text-right tabular" : "text-left",
                        )}
                      >
                        {aggregateCell(col, group.rows, group.aggregates)}
                      </td>
                    ))}
                  </tr>
                )}
                {(open || mine === "closed") &&
                  group.rows.map((row) => (
                    <tr key={getRowId(row)} inert={mine === "closed"} className="group/row transition-colors duration-150 hover:bg-hover">
                      {shown.map((col, i) => (
                        <td
                          key={col.key}
                          className={cn(
                            "border-b border-line px-3 text-fg in-data-leave:border-b-0 [tbody:last-child>tr:last-child>&]:border-b-0",
                            col.numeric ? "text-right tabular" : "text-left",
                            i === 0 && groupBy && "pl-9",
                            // A column with no width of its own takes what is left and truncates, instead of pushing the table wider.
                            flexible && col.width == null && "max-w-0",
                          )}
                        >
                          <div className={cn(box, col.numeric && "justify-end whitespace-nowrap")}>
                            <span className={cn("min-w-0 truncate", col.className)}>{col.cell ? col.cell(row) : String(field(row, col.key) ?? "")}</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            );
          })}

          {rows.length === 0 && (
            <tbody>
              <tr>
                <td colSpan={shown.length} className="h-32 px-4 text-center text-[13px] text-fg-3">
                  {empty}
                </td>
              </tr>
            </tbody>
          )}

          {/* The footer draws its top line as a shadow, so it lands on the last row's hairline instead of doubling it. */}
          {showTotals && (
            <tfoot>
              <tr>
                <th scope="row" colSpan={lead} className={cn("sticky bottom-0 z-(--z-sticky) bg-frame shadow-[0_-1px_0_var(--line)] px-3 text-left text-[12.5px] font-medium text-fg", h, groupBy && "pl-9")}>
                  Total <span className="ml-1 font-normal text-fg-3 tabular">{count(rows.length)}</span>
                </th>
                {shown.slice(lead).map((col) => (
                  <td key={col.key} className={cn("sticky bottom-0 z-(--z-sticky) bg-frame shadow-[0_-1px_0_var(--line)] px-3 font-medium whitespace-nowrap text-fg", h, col.numeric ? "text-right tabular" : "text-left")}>
                    {aggregateCell(col, rows, totals)}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}

const tool = cn(
  "relative inline-flex h-6 shrink-0 select-none items-center justify-center rounded-md px-1.5 text-[12px] text-fg-2",
  "transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:text-fg-4",
  "before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
  focusRing,
  "focus-visible:outline-offset-0",
);
