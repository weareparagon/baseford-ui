"use client";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease, spring } from "@/lib/motion";

const noop = () => () => {};
function useLocale(locale?: string) {
  const detected = useSyncExternalStore(noop, () => Intl.NumberFormat().resolvedOptions().locale, () => "en-US");
  return locale ?? detected;
}

/** Tracks an element's content width. 0 until the browser has measured it. */
function useWidth() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!node) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);
  return [setNode, width] as const;
}

const num = (v: unknown) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * Splits [lo, hi] into equal steps and says which one a value falls in.
 * A heatmap read by eye resolves five or six shades at most, so the scale is stepped rather than continuous:
 * every shade then has a range that can be printed in a key and pointed at.
 */
export function heatScale(lo: number, hi: number, steps = 5) {
  const k = Math.max(2, Math.round(steps));
  const span = hi - lo;
  const edges = Array.from({ length: k + 1 }, (_, i) => lo + (span * i) / k);
  const bucket = (v: number) => (span <= 0 ? 0 : Math.min(k - 1, Math.max(0, Math.floor(((v - lo) / span) * k))));
  return { steps: k, edges, bucket };
}

// The ink for step i of k: one hue from a faint wash to nearly solid. The low end stays visible
// against the surface, so a zero is still a cell and only a missing value is a hole.
const inkOf = (i: number, k: number) => 0.1 + 0.85 * (i / (k - 1)) ** 1.25;

export type HeatmapProps<T extends Record<string, unknown>> = Omit<React.ComponentProps<"div">, "children"> & {
  /** One object per cell, in any order. A pair with no object, or a null value, draws as missing. */
  data: T[];
  /** The field that picks a cell's column: an hour, a week, a station. */
  xKey: keyof T & string;
  /** The field that picks a cell's row: a weekday, a line, a failure mode. */
  yKey: keyof T & string;
  /** The numeric field drawn as shade. */
  valueKey: keyof T & string;
  /** Names the chart for screen readers. */
  label: string;
  /** Column order. Defaults to the order values first appear in the data. */
  columns?: string[];
  /** Row order, top first. Defaults to the order values first appear in the data. */
  rows?: string[];
  /** The value range the shades cover. Defaults to the data's own, from zero when nothing is negative. Fix it to compare two heatmaps. */
  domain?: [number, number];
  /** How many shades. */
  steps?: number;
  /** Text-color class for the ink, e.g. "text-danger" when a high value is bad. Defaults to the foreground. */
  tone?: string;
  /** Row height in pixels. */
  cellHeight?: number;
  /** Print each value in its cell when the cells are wide enough to hold it. */
  cellLabels?: boolean;
  formatValue?: (value: number) => string;
  formatX?: (x: string) => string;
  formatY?: (y: string) => string;
  /** What the value counts, for the tooltip: "Alarms", "Scrap rate". */
  valueLabel?: string;
  /** The shade key under the plot. Hover or press a shade to find its cells. */
  legend?: boolean;
  /** Cells become pressable: a click, Enter or Space calls this. Not called for missing cells. */
  onCellClick?: (datum: T, cell: { x: string; y: string; value: number }) => void;
  locale?: string;
  /** Loading: a skeleton with no data, or the last data dimmed while it refreshes. */
  loading?: boolean;
  emptyLabel?: string;
  /** Fade the cells in the first time the chart scrolls into view. */
  animated?: boolean;
};

export function Heatmap<T extends Record<string, unknown>>({
  data,
  xKey,
  yKey,
  valueKey,
  label,
  columns: columnsProp,
  rows: rowsProp,
  domain,
  steps = 5,
  tone,
  cellHeight = 26,
  cellLabels = false,
  formatValue,
  formatX,
  formatY,
  valueLabel = "Value",
  legend = true,
  onCellClick,
  locale: localeProp,
  loading = false,
  emptyLabel = "No data for this period",
  animated = true,
  className,
  ...rest
}: HeatmapProps<T>) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const tipId = useId();
  // The cell the pointer or the keyboard is on, and the one Tab lands on when neither is.
  const [active, setActive] = useState<{ r: number; c: number } | null>(null);
  const [home, setHome] = useState({ r: 0, c: 0 });
  const [keyboard, setKeyboard] = useState(false);
  const [pinned, setPinned] = useState(false);
  // A shade of the key, previewed by hover or held by a press.
  const [peek, setPeek] = useState<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);

  // The matrix: built once per change of data, never while the pointer moves.
  const { cols, rws, cells, lo, hi } = useMemo(() => {
    const seen = (key: string) => {
      const out: string[] = [];
      const set = new Set<string>();
      for (const d of data) {
        const v = String(d[key]);
        if (!set.has(v)) {
          set.add(v);
          out.push(v);
        }
      }
      return out;
    };
    const cols = columnsProp ?? seen(xKey);
    const rws = rowsProp ?? seen(yKey);
    const ci = new Map(cols.map((c, i) => [c, i]));
    const ri = new Map(rws.map((r, i) => [r, i]));
    const cells: ({ v: number; d: T } | null)[][] = rws.map(() => cols.map(() => null));
    let lo = Infinity;
    let hi = -Infinity;
    for (const d of data) {
      const r = ri.get(String(d[yKey]));
      const c = ci.get(String(d[xKey]));
      const v = num(d[valueKey]);
      if (r == null || c == null || v == null) continue;
      cells[r][c] = { v, d };
      [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
    }
    if (lo === Infinity) [lo, hi] = [0, 1];
    // Counts and rates read from zero; only a signed measure starts below it.
    if (lo > 0) lo = 0;
    return { cols, rws, cells, lo, hi };
  }, [data, xKey, yKey, valueKey, columnsProp, rowsProp]);

  const scale = useMemo(() => heatScale(domain?.[0] ?? lo, domain?.[1] ?? hi, steps), [domain, lo, hi, steps]);
  const nc = cols.length;
  const nr = rws.length;
  const colLabel = (c: number) => (formatX ? formatX(cols[c]) : cols[c]);
  const rowLabel = (r: number) => (formatY ? formatY(rws[r]) : rws[r]);

  // Geometry by arithmetic from one measured width, so the hover ring, the tooltip and the
  // cells can never disagree. Gutters are estimated from the longest label rather than measured.
  const geo = useMemo(() => {
    const longestRow = Math.max(0, ...rws.map((r) => (formatY ? formatY(r) : r).length));
    const left = Math.min(Math.round(width * 0.34), Math.ceil(longestRow * 7.4) + 16);
    const plotW = Math.max(0, width - left);
    // Dense grids trade their gaps for ink: under 8px a 2px gap would be a quarter of the cell.
    const gap = nc && plotW / nc < 8 ? 1 : 2;
    const cw = nc ? Math.max(1, (plotW - gap * (nc - 1)) / nc) : 0;
    const longestCol = Math.max(1, ...cols.map((c) => (formatX ? formatX(c) : c).length));
    const every = Math.max(1, Math.ceil((longestCol * 6.2 + 8) / (cw + gap)));
    return { left, plotW, gap, cw, every, x: (c: number) => left + c * (cw + gap), y: (r: number) => r * (cellHeight + gap) };
  }, [width, rws, cols, nc, cellHeight, formatX, formatY]);
  const { left, plotW, gap, cw, every } = geo;
  const plotH = nr ? nr * cellHeight + (nr - 1) * gap : cellHeight * 5 + gap * 4;
  const axisH = 22;

  const empty = !loading && (nc === 0 || nr === 0);
  const skeleton = loading && (nc === 0 || nr === 0);
  const live = nc > 0 && nr > 0;
  const drawn = !animated || inView;
  const radius = cw < 8 ? 1 : cw < 14 ? 2 : 3;
  const act = active && active.r < nr && active.c < nc ? active : null;
  const actCell = act ? cells[act.r][act.c] : null;
  const shade = held ?? peek;
  const tab = home.r < nr && home.c < nc ? home : { r: 0, c: 0 };

  // The ring and the tooltip ride motion values: sprung after the pointer, jumped for the keyboard.
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const side = useMotionValue(0);
  const tipX = useTransform([rx, side], ([x, s]: number[]) => `calc(${x}px + ${s < 0.5 ? cw + 10 : -10}px - ${s * 100}%)`);
  // The tooltip rides a value derived from the ring's, a little above the cell's top edge. Binding the ring's own
  // value to an element that mounts and unmounts loses the first jump after each mount.
  const tipY = useTransform(ry, (y) => y - 6);
  const wasOn = useRef(false);
  const tx = act ? geo.x(act.c) : null;
  const ty = act ? geo.y(act.r) : null;
  // The tooltip sits beside the cell, on the side with more room, so it never covers the cell it describes.
  const flip = tx != null && tx + cw / 2 > left + plotW / 2 ? 1 : 0;
  useEffect(() => {
    if (tx == null || ty == null) {
      wasOn.current = false;
      return;
    }
    side.jump(flip);
    if (!wasOn.current || reduce || keyboard) {
      rx.jump(tx);
      ry.jump(ty);
    } else {
      // A tight rest threshold: the ring must land on the cell exactly, not within half a pixel of it.
      animate(rx, tx, { ...spring.follow, restDelta: 0.01 });
      animate(ry, ty, { ...spring.follow, restDelta: 0.01 });
    }
    wasOn.current = true;
  }, [tx, ty, flip, reduce, keyboard, rx, ry, side]);

  // A tap pins the tooltip on touch; the next tap outside the chart lets it go.
  useEffect(() => {
    if (!pinned) return;
    const away = (e: PointerEvent) => {
      if (grid.current?.contains(e.target as Node)) return;
      setPinned(false);
      setActive(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [pinned]);

  // One listener on the plot finds the cell under the pointer by arithmetic; the gaps belong to the nearest cell.
  const cellAt = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - b.left - left;
    const py = e.clientY - b.top;
    if (px < -gap || px > plotW + gap || py < -gap || py > plotH + gap) return null;
    return {
      r: Math.min(nr - 1, Math.max(0, Math.floor(py / (cellHeight + gap)))),
      c: Math.min(nc - 1, Math.max(0, Math.floor(px / (cw + gap)))),
    };
  };
  const same = (a: { r: number; c: number } | null, b: { r: number; c: number } | null) => a?.r === b?.r && a?.c === b?.c;
  const focusCell = (r: number, c: number) => grid.current?.querySelector<HTMLElement>(`[data-cell="${r}:${c}"]`)?.focus({ preventScroll: true });
  const press = (r: number, c: number) => {
    const cell = cells[r]?.[c];
    if (cell && onCellClick) onCellClick(cell.d, { x: cols[c], y: rws[r], value: cell.v });
  };
  const range = (i: number) => `${fmt(scale.edges[i])} to ${fmt(scale.edges[i + 1])}`;
  const describe = (r: number, c: number) => {
    const cell = cells[r][c];
    return `${rowLabel(r)}, ${colLabel(c)}: ${cell ? fmt(cell.v) : "no data"}`;
  };
  // Values print only when the widest one fits with room to spare, so a column never shows half its numbers.
  const widest = useMemo(() => Math.max(0, ...cells.flat().map((cell) => (cell ? fmt(cell.v).length : 0))), [cells, fmt]);
  const printed = cellLabels && cw >= widest * 6.2 + 6 && cellHeight >= 18;

  return (
    <div
      ref={root}
      data-slot="heatmap"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 flex-col gap-3 text-fg", className)}
      {...rest}
    >
      <div ref={measure} className="relative w-full select-none" style={{ height: plotH + axisH }}>
        {width > 0 && live && (
          <div
            ref={grid}
            role="grid"
            aria-label={label}
            aria-rowcount={nr + 1}
            aria-colcount={nc + 1}
            className={cn("absolute inset-0 touch-pan-y transition-opacity duration-200", loading && "opacity-50", onCellClick && actCell && "cursor-pointer")}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const at = cellAt(e);
              if (same(at, act)) return;
              setKeyboard(false);
              setActive(at);
            }}
            onPointerDown={(e) => {
              const at = cellAt(e);
              setKeyboard(false);
              if (e.pointerType !== "mouse") {
                // A second tap on the pinned cell lets it go.
                const off = pinned && same(at, act);
                setPinned(!!at && !off);
                setActive(off ? null : at);
              }
              if (at) setHome(at);
            }}
            onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
            onClick={(e) => {
              // Keyboard activation arrives as a click with no pointer detail; the key handler has dealt with it.
              if (e.detail === 0 || !act) return;
              press(act.r, act.c);
            }}
            onFocus={(e) => {
              const at = (e.target as HTMLElement).dataset.cell?.split(":").map(Number);
              if (!at || !(e.target as HTMLElement).matches(":focus-visible")) return;
              setKeyboard(true);
              setActive({ r: at[0], c: at[1] });
            }}
            onBlur={(e) => {
              if (e.currentTarget.contains(e.relatedTarget) || pinned) return;
              setActive(null);
            }}
            onKeyDown={(e) => {
              const from = act ?? tab;
              let to: { r: number; c: number } | undefined;
              if (e.key === "ArrowRight") to = { r: from.r, c: Math.min(nc - 1, from.c + 1) };
              else if (e.key === "ArrowLeft") to = { r: from.r, c: Math.max(0, from.c - 1) };
              else if (e.key === "ArrowDown") to = { r: Math.min(nr - 1, from.r + 1), c: from.c };
              else if (e.key === "ArrowUp") to = { r: Math.max(0, from.r - 1), c: from.c };
              else if (e.key === "Home") to = { r: e.ctrlKey || e.metaKey ? 0 : from.r, c: 0 };
              else if (e.key === "End") to = { r: e.ctrlKey || e.metaKey ? nr - 1 : from.r, c: nc - 1 };
              else if (e.key === "PageUp") to = { r: 0, c: from.c };
              else if (e.key === "PageDown") to = { r: nr - 1, c: from.c };
              else if ((e.key === "Enter" || e.key === " ") && onCellClick && act) {
                e.preventDefault();
                press(act.r, act.c);
                return;
              } else if (e.key === "Escape" && act) {
                e.preventDefault();
                setPinned(false);
                setActive(null);
                return;
              }
              if (!to) return;
              e.preventDefault();
              setKeyboard(true);
              setActive(to);
              setHome(to);
              focusCell(to.r, to.c);
            }}
          >
            {/* Column headers come first in the DOM so the grid reads top-down, and sit under the plot like an axis. */}
            <div role="row" aria-rowindex={1} className="absolute left-0 text-[11px] tabular" style={{ top: plotH + 7, width }}>
              <span role="columnheader" aria-colindex={1} className="sr-only">
                {yKey}
              </span>
              {cols.map((_, c) => {
                // Labels thin to every 2nd, 3rd… when they would collide; the hovered column always names itself.
                const shown = c % every === 0;
                const lit = act?.c === c;
                return (
                  <span
                    key={c}
                    role="columnheader"
                    aria-colindex={c + 2}
                    className={cn(
                      "absolute top-0 -translate-x-1/2 whitespace-nowrap transition-[color,opacity] duration-150",
                      lit ? "text-fg" : "text-fg-3",
                      !shown && !lit && "opacity-0",
                      // A neighbour steps aside while the hovered column names itself in its place.
                      shown && !lit && act && Math.abs(act.c - c) < every && act.c % every !== 0 && "opacity-0",
                    )}
                    style={{ left: geo.x(c) + cw / 2 }}
                  >
                    {colLabel(c)}
                  </span>
                );
              })}
            </div>

            {rws.map((_, r) => (
              <div key={r} role="row" aria-rowindex={r + 2}>
                <span
                  role="rowheader"
                  aria-colindex={1}
                  className={cn("absolute left-0 flex items-center truncate pr-3 text-[12px] transition-colors duration-150", act?.r === r ? "text-fg" : "text-fg-2")}
                  style={{ top: geo.y(r), height: cellHeight, width: left }}
                >
                  <span className="truncate">{rowLabel(r)}</span>
                </span>
                {cols.map((_, c) => {
                  const cell = cells[r][c];
                  const b = cell ? scale.bucket(cell.v) : -1;
                  const ink = cell ? inkOf(b, scale.steps) : 0;
                  const quiet = shade != null && b !== shade;
                  const isTab = tab.r === r && tab.c === c;
                  return (
                    <div
                      key={c}
                      role="gridcell"
                      aria-colindex={c + 2}
                      aria-label={describe(r, c)}
                      aria-describedby={act?.r === r && act.c === c ? tipId : undefined}
                      data-cell={`${r}:${c}`}
                      data-missing={cell ? undefined : ""}
                      tabIndex={isTab ? 0 : -1}
                      className={cn("absolute outline-none", tone ?? "text-fg")}
                      style={{ left: geo.x(c), top: geo.y(r), width: cw, height: cellHeight }}
                    >
                      {cell ? (
                        <span
                          aria-hidden
                          className="absolute inset-0 bg-current transition-opacity duration-300 motion-reduce:transition-none"
                          style={{ borderRadius: radius, opacity: !drawn ? 0 : quiet ? ink * 0.25 : ink }}
                        />
                      ) : (
                        // Missing is a hole with a dashed edge, never the lightest shade: "nothing happened" and "nothing was recorded" are different facts.
                        <span aria-hidden className={cn("absolute inset-0 border border-dashed border-line-2 transition-opacity duration-300", (!drawn || shade != null) && "opacity-40")} style={{ borderRadius: radius }} />
                      )}
                      {printed && cell && (
                        <span
                          aria-hidden
                          className={cn(
                            "absolute inset-0 grid place-items-center text-2xs tabular transition-opacity duration-300 motion-reduce:transition-none",
                            // Over the dark half of the scale the digits take the surface color.
                            ink > 0.5 ? "font-medium text-raised" : "text-fg",
                            (!drawn || quiet) && "opacity-0",
                          )}
                        >
                          {fmt(cell.v)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}

            {/* One ring for the whole grid: it travels to the cell in focus instead of every cell fading its own. */}
            <motion.span
              aria-hidden
              className={cn("pointer-events-none absolute left-0 top-0 border-[1.5px]", keyboard ? "border-fg" : "border-fg-2")}
              style={{ x: rx, y: ry, width: cw + 6, height: cellHeight + 6, marginLeft: -3, marginTop: -3, borderRadius: radius + 3 }}
              initial={false}
              animate={{ opacity: act ? 1 : 0 }}
              transition={{ duration: 0.1 }}
            />

            <AnimatePresence>
              {act && (
                <motion.div
                  key="tip"
                  id={tipId}
                  role="tooltip"
                  className="pointer-events-none absolute left-0 top-0 z-(--z-tooltip)"
                  style={{ x: tipX, y: tipY }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.14, ease: ease.out }}
                >
                  <div className="min-w-[132px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    <div className="mb-1.5 whitespace-nowrap text-[11.5px] text-fg-2">
                      {rowLabel(act.r)} · {colLabel(act.c)}
                    </div>
                    <div className="flex items-center gap-2 whitespace-nowrap text-[12px]">
                      <span className={cn("relative size-2 shrink-0", tone ?? "text-fg")}>
                        {actCell ? (
                          <span className="absolute inset-0 rounded-[2px] bg-current" style={{ opacity: inkOf(scale.bucket(actCell.v), scale.steps) }} />
                        ) : (
                          <span className="absolute inset-0 rounded-[2px] border border-dashed border-fg-4" />
                        )}
                      </span>
                      <span className="flex-1 text-fg-2">{valueLabel}</span>
                      <span className={cn("pl-3 tabular", actCell ? "font-medium text-fg" : "text-fg-3")}>{actCell ? fmt(actCell.v) : "No data"}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {width > 0 && skeleton && (
          <div aria-hidden className="absolute inset-x-0 top-0 grid gap-0.5 motion-safe:animate-pulse-soft" style={{ gridTemplateColumns: "repeat(12, minmax(0, 1fr))" }}>
            {Array.from({ length: 60 }, (_, i) => (
              <span key={i} className="rounded-[3px] bg-fg/[0.06]" style={{ height: cellHeight }} />
            ))}
          </div>
        )}
        {empty && (
          <div role="status" className="absolute inset-0 grid place-items-center rounded-md border border-dashed border-line-2 text-[12.5px] text-fg-3">
            {emptyLabel}
          </div>
        )}
      </div>

      {legend && live && (
        <div role="group" aria-label={`${valueLabel} scale`} className="flex items-center gap-2 text-2xs text-fg-3 tabular" style={{ paddingLeft: width > 0 ? left : 0 }}>
          <span>{fmt(scale.edges[0])}</span>
          <div className="flex gap-0.5" onPointerLeave={() => setPeek(null)}>
            {Array.from({ length: scale.steps }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={held === i}
                aria-label={`Highlight ${range(i)}`}
                onClick={() => setHeld(held === i ? null : i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPeek(i)}
                onFocus={() => setPeek(i)}
                onBlur={() => setPeek(null)}
                className={cn(
                  "relative h-3 w-5 rounded-[3px] outline-none transition-[scale] duration-100 active:scale-[0.92]",
                  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
                  // The swatch is small; the hit area is not.
                  "before:absolute before:-inset-y-4 before:-inset-x-px before:content-['']",
                  tone ?? "text-fg",
                )}
              >
                <span aria-hidden className="absolute inset-0 rounded-[3px] bg-current transition-opacity duration-150" style={{ opacity: shade != null && shade !== i ? inkOf(i, scale.steps) * 0.3 : inkOf(i, scale.steps) }} />
                <span aria-hidden className={cn("absolute -inset-[3px] rounded-[5px] border border-fg-2 transition-opacity duration-150", held === i ? "opacity-100" : "opacity-0")} />
              </button>
            ))}
          </div>
          <span>{fmt(scale.edges[scale.steps])}</span>
          {/* The range a shade stands for, in a fixed slot so the key never shifts when it appears. */}
          <span aria-live="polite" className={cn("ml-1 whitespace-nowrap text-fg-2 transition-opacity duration-150", shade == null && "opacity-0")}>
            {shade != null ? range(shade) : range(0)}
          </span>
        </div>
      )}
    </div>
  );
}
