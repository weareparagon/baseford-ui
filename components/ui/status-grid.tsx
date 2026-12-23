"use client";
import { memo, useCallback, useEffect, useId, useMemo, useRef } from "react";
import { cn } from "@/lib/cn";
import NumberFlow from "@/lib/number";
import { useControllableState } from "@/lib/use-controllable-state";

export type UnitState = "normal" | "advisory" | "caution" | "fault" | "offline";

/** Worst first: the order of the summary chips and the group counts. */
export const unitStates: UnitState[] = ["fault", "caution", "advisory", "normal", "offline"];

export const unitStateLabels: Record<UnitState, string> = {
  fault: "Fault",
  caution: "Caution",
  advisory: "Advisory",
  normal: "Normal",
  offline: "Offline",
};

export type StatusUnit = {
  /** Shown on the tile and unique in the grid: a tail number, machine tag, site code. */
  id: string;
  state: UnitState;
  /** The one reading worth a glance: "FMC", "71 °C", "No link". */
  reading?: string;
  /** Group key, also the default group heading. */
  group?: string;
  /** A fuller name for the accessible label: "KC-46A, Alpha flight". */
  name?: string;
  /** Makes the tile a link. */
  href?: string;
};

export type StatusCounts = Record<UnitState, number>;
export type StatusFilter = UnitState | null;

const tones: Record<UnitState, string> = {
  fault: "text-danger",
  caution: "text-warning",
  advisory: "text-info",
  normal: "text-success",
  offline: "text-fg-4",
};
const toneVars: Record<UnitState, string> = {
  fault: "var(--danger)",
  caution: "var(--warning)",
  advisory: "var(--info)",
  normal: "var(--success)",
  offline: "var(--fg-4)",
};

const count = (units: StatusUnit[]): StatusCounts => {
  const c: StatusCounts = { fault: 0, caution: 0, advisory: 0, normal: 0, offline: 0 };
  for (const u of units) c[u.state]++;
  return c;
};

/** Counts, groups and the state filter for a set of units, for composing the parts yourself. */
export function useStatusGrid(
  units: StatusUnit[],
  { filter: filterProp, defaultFilter = null, onFilterChange }: { filter?: StatusFilter; defaultFilter?: StatusFilter; onFilterChange?: (filter: StatusFilter) => void } = {},
) {
  const [filter, setFilter] = useControllableState<StatusFilter>({ value: filterProp, defaultValue: defaultFilter, onChange: onFilterChange });
  const model = useMemo(() => {
    const byGroup = new Map<string, StatusUnit[]>();
    for (const u of units) {
      const key = u.group ?? "";
      const list = byGroup.get(key);
      if (list) list.push(u);
      else byGroup.set(key, [u]);
    }
    // Group counts always describe the whole group; the filter only decides which tiles are drawn.
    const groups = Array.from(byGroup, ([key, all]) => ({
      key,
      label: key,
      total: all.length,
      counts: count(all),
      units: filter ? all.filter((u) => u.state === filter) : all,
    }));
    return { counts: count(units), total: units.length, groups, shown: groups.reduce((n, g) => n + g.units.length, 0) };
  }, [units, filter]);
  return { ...model, filter, setFilter };
}

/* -------------------------------------------------------------------------------------------------
 * Root: the keyboard model, and the whole assembly when it is handed `units`
 * -----------------------------------------------------------------------------------------------*/

export type StatusGridProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  /** Names the grid: "Flight line", "Cell 4 machines". */
  label: string;
  /** With units, the grid draws its summary, groups and tiles. Without, compose the parts as children. */
  units?: StatusUnit[];
  /** The state the grid is narrowed to, or null for all. */
  filter?: StatusFilter;
  defaultFilter?: StatusFilter;
  onFilterChange?: (filter: StatusFilter) => void;
  /** Called when a tile is pressed (units mode). */
  onUnitSelect?: (unit: StatusUnit) => void;
  /** Headings for group keys, when the key is not the heading. */
  groupLabels?: Record<string, string>;
  /** Override the state words. */
  stateLabels?: Partial<Record<UnitState, string>>;
  /** Narrowest a tile may get, in px. Columns fill the width from there. */
  tileMinWidth?: number;
};

const TILE = "[data-status-tile]";

export function StatusGrid({
  label,
  units,
  filter: filterProp,
  defaultFilter,
  onFilterChange,
  onUnitSelect,
  groupLabels,
  stateLabels,
  tileMinWidth = 84,
  className,
  style,
  children,
  ref,
  onKeyDown,
  onFocus,
  onClick,
  ...rest
}: StatusGridProps) {
  const root = useRef<HTMLDivElement | null>(null);
  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      root.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  const grid = useStatusGrid(units ?? [], { filter: filterProp, defaultFilter, onFilterChange });
  const words = { ...unitStateLabels, ...stateLabels };

  // Roving tabindex lives in the DOM, not in state: moving focus across 200 tiles re-renders none of them.
  // After every render (tiles come and go with the filter) make sure exactly one tile is in the tab order.
  useEffect(() => {
    const el = root.current;
    if (el && !el.querySelector(`${TILE}[tabindex="0"]`)) el.querySelector(TILE)?.setAttribute("tabindex", "0");
  });

  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const el = root.current;
    const from = (e.target as HTMLElement).closest<HTMLElement>(TILE);
    if (!el || !from) return;
    const tiles = Array.from(el.querySelectorAll<HTMLElement>(TILE));
    const i = tiles.indexOf(from);
    let to: HTMLElement | undefined;

    if (e.key === "ArrowRight") to = tiles[i + 1];
    else if (e.key === "ArrowLeft") to = tiles[i - 1];
    else if ((e.key === "Home" || e.key === "End") && (e.ctrlKey || e.metaKey)) to = e.key === "Home" ? tiles[0] : tiles[tiles.length - 1];
    else if (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "Home" || e.key === "End") {
      // Columns reflow with the width, so rows are read from the layout: one pass of reads, no writes.
      const rects = tiles.map((t) => t.getBoundingClientRect());
      const here = rects[i];
      if (e.key === "Home" || e.key === "End") {
        const row = tiles.filter((_, k) => Math.abs(rects[k].top - here.top) < 2);
        to = e.key === "Home" ? row[0] : row[row.length - 1];
      } else {
        const down = e.key === "ArrowDown";
        let rowTop: number | null = null;
        let best = Infinity;
        // Tiles are in reading order, so the nearest row is the first one found walking away from here.
        for (let k = down ? i + 1 : i - 1; k >= 0 && k < tiles.length; k += down ? 1 : -1) {
          const r = rects[k];
          if (down ? r.top <= here.top + 2 : r.top >= here.top - 2) continue;
          if (rowTop == null) rowTop = r.top;
          else if (Math.abs(r.top - rowTop) > 2) break;
          const d = Math.abs(r.left - here.left);
          if (d < best) {
            best = d;
            to = tiles[k];
          }
        }
      }
    } else return;

    e.preventDefault();
    to?.focus();
  };

  return (
    <div
      ref={setRoot}
      role="group"
      aria-label={label}
      data-slot="status-grid"
      data-filter={grid.filter ?? "all"}
      className={cn("flex w-full min-w-0 flex-col gap-3", className)}
      style={{ "--tile-min": `${tileMinWidth}px`, ...style } as React.CSSProperties}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented) move(e);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        const tile = (e.target as HTMLElement).closest?.(TILE);
        if (!tile || tile.getAttribute("tabindex") === "0") return;
        root.current?.querySelectorAll(`${TILE}[tabindex="0"]`).forEach((t) => t.setAttribute("tabindex", "-1"));
        tile.setAttribute("tabindex", "0");
      }}
      onClick={(e) => {
        onClick?.(e);
        if (!onUnitSelect || !units) return;
        const id = (e.target as HTMLElement).closest<HTMLElement>(TILE)?.dataset.unit;
        const unit = id != null ? units.find((u) => u.id === id) : undefined;
        if (unit) onUnitSelect(unit);
      }}
      {...rest}
    >
      {units ? (
        <>
          <StatusSummary counts={grid.counts} total={grid.total} filter={grid.filter} onFilterChange={grid.setFilter} stateLabels={stateLabels} />
          {grid.groups.map(
            (g) =>
              g.units.length > 0 && (
                <StatusGridGroup key={g.key} label={groupLabels?.[g.key] ?? g.label} counts={g.counts} total={g.total} stateLabels={stateLabels}>
                  {g.units.map((u) => (
                    <StatusTile key={u.id} unit={u} stateLabels={stateLabels} />
                  ))}
                </StatusGridGroup>
              ),
          )}
          {grid.total === 0 ? (
            <p className="py-8 text-center text-[12.5px] text-fg-3">No units are reporting yet</p>
          ) : (
            grid.shown === 0 &&
            grid.filter && (
              <div className="flex flex-col items-center gap-2 py-8 text-[12.5px] text-fg-3">
                <p>No units are in {words[grid.filter].toLowerCase()}</p>
                <button
                  type="button"
                  onClick={() => grid.setFilter(null)}
                  className="h-7 rounded-md border border-line-2 bg-raised px-2.5 text-[12px] font-medium text-fg shadow-[var(--shadow)] outline-none transition-[background-color,border-color,scale] duration-150 hover:border-fg-4 hover:bg-hover focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 active:scale-[0.97]"
                >
                  Show all units
                </button>
              </div>
            )
          )}
        </>
      ) : (
        children
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Summary: counts by state that double as the filter
 * -----------------------------------------------------------------------------------------------*/

export type StatusSummaryProps = Omit<React.ComponentProps<"div">, "children"> & {
  counts: StatusCounts;
  /** Defaults to the sum of counts. */
  total?: number;
  filter?: StatusFilter;
  /** Leave out for a read-only summary: the chips become plain counts. */
  onFilterChange?: (filter: StatusFilter) => void;
  stateLabels?: Partial<Record<UnitState, string>>;
};

export function StatusSummary({ counts, total, filter = null, onFilterChange, stateLabels, className, ...rest }: StatusSummaryProps) {
  const words = { ...unitStateLabels, ...stateLabels };
  const all = total ?? unitStates.reduce((n, s) => n + counts[s], 0);
  const chip =
    "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-line px-2 text-[12px] text-fg-2 pointer-coarse:h-9";
  const pressable =
    "outline-none transition-[background-color,border-color,color,scale] duration-100 hover:border-line-2 hover:bg-hover hover:text-fg focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 active:scale-[0.97] aria-pressed:border-fg-4 aria-pressed:bg-hover aria-pressed:text-fg disabled:pointer-events-none disabled:opacity-45";
  const number = "font-mono text-[11.5px] font-medium text-fg tabular";

  const items: { key: StatusFilter; word: string; n: number }[] = [
    { key: null, word: "All", n: all },
    ...unitStates.map((s) => ({ key: s, word: words[s], n: counts[s] })),
  ];

  return (
    <div
      role="group"
      aria-label={onFilterChange ? "Filter by state" : "Units by state"}
      data-slot="status-summary"
      className={cn("flex flex-wrap gap-1.5", className)}
      {...rest}
    >
      {items.map(({ key, word, n }) => {
        const body = (
          <>
            {key && <StateShape state={key} className={tones[key]} />}
            {word}
            <NumberFlow value={n} className={number} />
          </>
        );
        return onFilterChange ? (
          <button
            key={key ?? "all"}
            type="button"
            aria-pressed={filter === key}
            // An empty state can't be filtered to, unless it is the one already showing.
            disabled={key !== null && n === 0 && filter !== key}
            onClick={() => onFilterChange(filter === key ? null : key)}
            className={cn(chip, pressable)}
          >
            {body}
          </button>
        ) : (
          <span key={key ?? "all"} className={chip}>
            {body}
          </span>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Group: a heading, its counts, and the tiles
 * -----------------------------------------------------------------------------------------------*/

export type StatusGridGroupProps = React.ComponentProps<"section"> & {
  label: string;
  /** Counts for the whole group, shown beside the heading. */
  counts?: StatusCounts;
  total?: number;
  stateLabels?: Partial<Record<UnitState, string>>;
};

export function StatusGridGroup({ label, counts, total, stateLabels, className, children, ...rest }: StatusGridGroupProps) {
  const id = useId();
  const words = { ...unitStateLabels, ...stateLabels };
  const present = counts ? unitStates.filter((s) => counts[s] > 0) : [];
  return (
    <section role="group" aria-labelledby={id} data-slot="status-grid-group" className={cn("flex min-w-0 flex-col gap-1.5", className)} {...rest}>
      <div className="flex items-center gap-2.5">
        <h3 id={id} className="min-w-0 truncate font-mono text-2xs uppercase tracking-[0.08em] text-fg-3">
          {label}
        </h3>
        <span aria-hidden className="h-px min-w-3 flex-1 bg-line" />
        {counts && (
          <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-fg-2 tabular">
            {present.map((s) => (
              <span key={s} className="inline-flex items-center gap-1">
                <StateShape state={s} size={8} className={tones[s]} />
                <NumberFlow value={counts[s]} />
                <span className="sr-only">{words[s].toLowerCase()}</span>
              </span>
            ))}
            {total != null && (
              <span className="text-fg-4">
                <span aria-hidden>/ </span>
                {total}
                <span className="sr-only"> units</span>
              </span>
            )}
          </span>
        )}
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(var(--tile-min,84px),1fr))] gap-1">{children}</div>
    </section>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Tile
 * -----------------------------------------------------------------------------------------------*/

export type StatusTileProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & {
  unit: StatusUnit;
  stateLabels?: Partial<Record<UnitState, string>>;
  ref?: React.Ref<HTMLElement>;
};

const surfaces: Record<UnitState, string> = {
  fault: "border-danger/40 bg-danger-soft",
  caution: "border-warning/35 bg-warning-soft",
  advisory: "border-line bg-raised",
  normal: "border-line bg-raised",
  offline: "border-dashed border-line-2 bg-transparent",
};

// Memoized on the unit object: a feed that replaces only the units that changed re-renders only those tiles.
export const StatusTile = memo(function StatusTile({ unit, stateLabels, className, ref, ...rest }: StatusTileProps) {
  const el = useRef<HTMLElement | null>(null);
  const prev = useRef(unit.state);
  const word = stateLabels?.[unit.state] ?? unitStateLabels[unit.state];

  // A change of state rings the tile once in its new tone and lets go. No animation exists at rest.
  useEffect(() => {
    if (prev.current === unit.state) return;
    prev.current = unit.state;
    const tone = toneVars[unit.state];
    const anim = el.current?.animate(
      [
        { boxShadow: `0 0 0 2px ${tone}` },
        { boxShadow: `0 0 0 2px ${tone}`, offset: 0.45 },
        { boxShadow: "0 0 0 2px transparent" },
      ],
      { duration: 1600, easing: "ease-out" },
    );
    return () => anim?.cancel();
  }, [unit.state]);

  const setRef = (node: HTMLElement | null) => {
    el.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const shared = {
    "data-status-tile": "",
    "data-unit": unit.id,
    "data-state": unit.state,
    tabIndex: -1,
    "aria-label": [unit.name ? `${unit.id}, ${unit.name}` : unit.id, word, unit.reading].filter(Boolean).join(", "),
    className: cn(
      "flex h-11 min-w-0 cursor-default select-none flex-col justify-center gap-0.5 rounded-md border px-2 text-left",
      "outline-none transition-[background-color,border-color,scale] duration-100 hover:border-fg-4 active:scale-[0.97]",
      "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
      surfaces[unit.state],
      className,
    ),
    ...rest,
  };
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-1.5">
        <StateShape state={unit.state} className={tones[unit.state]} />
        <span className={cn("min-w-0 truncate font-mono text-[12px] font-medium leading-4", unit.state === "offline" ? "text-fg-3" : "text-fg")}>{unit.id}</span>
      </span>
      <span className={cn("block min-h-3.5 truncate font-mono text-2xs", unit.state === "offline" ? "text-fg-4" : "text-fg-3")}>{unit.reading ?? word}</span>
    </>
  );

  return unit.href ? (
    <a ref={setRef} href={unit.href} {...shared}>
      {body}
    </a>
  ) : (
    <button ref={setRef} type="button" {...shared}>
      {body}
    </button>
  );
});

/**
 * One shape per state, so nothing rests on color: square fault, triangle caution,
 * diamond advisory, circle normal, hollow ring offline.
 */
export function StateShape({ state, size = 10, className }: { state: UnitState; size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 10 10" className={cn("shrink-0", className)}>
      {state === "fault" && <rect x="1.2" y="1.2" width="7.6" height="7.6" rx="0.8" fill="currentColor" />}
      {state === "caution" && <path d="M5 1 9.4 8.8H.6Z" fill="currentColor" />}
      {state === "advisory" && <path d="M5 .5 9.5 5 5 9.5.5 5Z" fill="currentColor" />}
      {state === "normal" && <circle cx="5" cy="5" r="4" fill="currentColor" />}
      {state === "offline" && <circle cx="5" cy="5" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.4" />}
    </svg>
  );
}
