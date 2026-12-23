"use client";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { useControllableState } from "@/lib/use-controllable-state";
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

const niceStep = (raw: number) => {
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
};
/** Round ticks inside [lo, hi]. Positions have no baseline to be honest about, so zero is not forced in. */
function ticksIn(lo: number, hi: number, count: number) {
  if (!(hi > lo)) return { ticks: [lo], step: 1 };
  const step = niceStep((hi - lo) / Math.max(1, count));
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) ticks.push(Math.round(v / step) * step + 0);
  return { ticks, step };
}
function decimals(step: number, cap = 4) {
  for (let d = 0; d < cap; d++) if (Math.abs(step * 10 ** d - Math.round(step * 10 ** d)) < 1e-6) return d;
  return cap;
}
/** The data's range, widened to round numbers so no point sits on the frame. */
function niceExtent(values: number[], count: number): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
  if (!Number.isFinite(lo)) return [0, 1];
  if (lo === hi) [lo, hi] = [lo - 1, hi + 1];
  const step = niceStep((hi - lo) / count);
  return [Math.floor(lo / step + 1e-9) * step, Math.ceil(hi / step - 1e-9) * step];
}

const f = (n: number) => n.toFixed(1);
// Category is carried by shape first and ink second, so two groups never differ by shade alone.
const shapes = ["circle", "square", "diamond", "triangle", "plus"] as const;
type Shape = (typeof shapes)[number];
function marker(shape: Shape, x: number, y: number, r: number) {
  if (shape === "circle") return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
  if (shape === "square") {
    const s = r * 0.9;
    return `M${f(x - s)} ${f(y - s)}h${f(2 * s)}v${f(2 * s)}h${f(-2 * s)}Z`;
  }
  if (shape === "diamond") {
    const d = r * 1.3;
    return `M${f(x)} ${f(y - d)}L${f(x + d)} ${f(y)}L${f(x)} ${f(y + d)}L${f(x - d)} ${f(y)}Z`;
  }
  if (shape === "triangle") {
    const t = r * 1.3;
    return `M${f(x)} ${f(y - t)}L${f(x + t * 0.95)} ${f(y + t * 0.75)}L${f(x - t * 0.95)} ${f(y + t * 0.75)}Z`;
  }
  const a = r * 1.2;
  const w = r * 0.42;
  return `M${f(x - w)} ${f(y - a)}h${f(2 * w)}v${f(a - w)}h${f(a - w)}v${f(2 * w)}h${f(w - a)}v${f(a - w)}h${f(-2 * w)}v${f(w - a)}h${f(w - a)}v${f(-2 * w)}h${f(a - w)}Z`;
}
const inks = [0.9, 0.62, 0.45, 0.34, 0.26];

/** Ordinary least squares of y on x, with the share of variance it explains. Null when x never varies. */
export function leastSquares(points: { x: number; y: number }[]) {
  const n = points.length;
  if (n < 2) return null;
  let sx = 0;
  let sy = 0;
  for (const p of points) [sx, sy] = [sx + p.x, sy + p.y];
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) ** 2;
  }
  if (!sxx) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r2: syy ? (sxy * sxy) / (sxx * syy) : 1 };
}

const CELL = 32;
const REACH = 28;

export type ScatterCategory = {
  /** The value of categoryKey this entry describes. */
  key: string;
  label: string;
  /** Text-color class for this category's markers, e.g. "text-danger". Defaults to the foreground at a stepped opacity. */
  className?: string;
};
export type ScatterDomain = { x: [number, number]; y: [number, number] };

export type ScatterPlotProps<T extends Record<string, unknown>> = Omit<React.ComponentProps<"div">, "children"> & {
  data: T[];
  xKey: keyof T & string;
  yKey: keyof T & string;
  /** Names the chart for screen readers. */
  label: string;
  /** A field that groups points. Each group gets its own marker shape. */
  categoryKey?: keyof T & string;
  /** Order, labels and inks for the groups. Defaults to the values found in the data. */
  categories?: ScatterCategory[];
  /** A numeric field drawn as marker area. */
  sizeKey?: keyof T & string;
  /** Smallest and largest marker radius in pixels. */
  sizeRange?: [number, number];
  /** A field that names a point in the tooltip: a tail number, a part, a case. */
  nameKey?: keyof T & string;
  /** Axis titles, also used as row labels in the tooltip. */
  xLabel?: string;
  yLabel?: string;
  sizeLabel?: string;
  formatX?: (value: number) => string;
  formatY?: (value: number) => string;
  formatSize?: (value: number) => string;
  /** Draw the least-squares line through the visible groups and print r². */
  trend?: boolean;
  /** Drag a rectangle to zoom into it. Double-click, Escape or the reset button zooms back out. */
  zoomable?: boolean;
  /** The zoomed range (controlled). Null shows everything. */
  domain?: ScatterDomain | null;
  defaultDomain?: ScatterDomain | null;
  onDomainChange?: (domain: ScatterDomain | null) => void;
  /** Category keys hidden by the legend (controlled). */
  hidden?: string[];
  defaultHidden?: string[];
  onHiddenChange?: (hidden: string[]) => void;
  /** Plot height in pixels. */
  height?: number;
  locale?: string;
  /** Loading: a placeholder with no data, or the last data dimmed while it refreshes. */
  loading?: boolean;
  emptyLabel?: string;
  /** Fade the points in and draw the trend line the first time the chart scrolls into view. */
  animated?: boolean;
};

export function ScatterPlot<T extends Record<string, unknown>>({
  data,
  xKey,
  yKey,
  label,
  categoryKey,
  categories: categoriesProp,
  sizeKey,
  sizeRange = [2.5, 8],
  nameKey,
  xLabel,
  yLabel,
  sizeLabel,
  formatX,
  formatY,
  formatSize,
  trend = false,
  zoomable = true,
  domain: domainProp,
  defaultDomain = null,
  onDomainChange,
  hidden: hiddenProp,
  defaultHidden = [],
  onHiddenChange,
  height = 240,
  locale: localeProp,
  loading = false,
  emptyLabel = "No data to plot",
  animated = true,
  className,
  ...rest
}: ScatterPlotProps<T>) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [zoom, setZoom] = useControllableState<ScatterDomain | null>({ value: domainProp, defaultValue: defaultDomain, onChange: onDomainChange });
  const [hidden, setHidden] = useControllableState({ value: hiddenProp, defaultValue: defaultHidden, onChange: onHiddenChange });
  const [index, setIndex] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [brushing, setBrushing] = useState(false);
  const clip = useId();
  const descId = useId();
  const [rMin, rMax] = sizeRange;

  const nf = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }), [locale]);
  const fx = formatX ?? nf.format;
  const fy = formatY ?? nf.format;
  const fs = formatSize ?? nf.format;

  // Clean rows once: finite x and y, a category index, a size.
  const model = useMemo(() => {
    const found: string[] = [];
    const rows: { i: number; x: number; y: number; c: number; s: number | null }[] = [];
    const cats = categoriesProp ? categoriesProp.map((c) => c.key) : found;
    data.forEach((d, i) => {
      const x = Number(d[xKey]);
      const y = Number(d[yKey]);
      if (d[xKey] == null || d[yKey] == null || !Number.isFinite(x) || !Number.isFinite(y)) return;
      let c = 0;
      if (categoryKey) {
        const key = String(d[categoryKey]);
        c = cats.indexOf(key);
        if (c < 0) {
          if (categoriesProp) return;
          c = found.push(key) - 1;
        }
      }
      const s = sizeKey ? Number(d[sizeKey]) : NaN;
      rows.push({ i, x, y, c, s: Number.isFinite(s) ? s : null });
    });
    const categories: ScatterCategory[] = categoryKey ? (categoriesProp ?? found.map((key) => ({ key, label: key }))) : [];
    const sizes = rows.map((r) => r.s).filter((s): s is number => s != null);
    return {
      rows,
      categories,
      full: { x: niceExtent(rows.map((r) => r.x), 5), y: niceExtent(rows.map((r) => r.y), 4) } as ScatterDomain,
      sMin: sizes.length ? Math.min(...sizes) : 0,
      sMax: sizes.length ? Math.max(...sizes) : 0,
    };
  }, [data, xKey, yKey, categoryKey, categoriesProp, sizeKey]);
  const { rows, categories, full } = model;
  const view = zoom ?? full;
  const [x0, x1] = view.x;
  const [y0, y1] = view.y;

  // Everything drawn: scales, one path per category, the hover grid and the trend. Rebuilt on data, size, zoom
  // or legend changes only. Moving the pointer reads from it and builds nothing.
  const geo = useMemo(() => {
    const yT = ticksIn(y0, y1, 4);
    const yPlaces = decimals(yT.step);
    const yNf = new Intl.NumberFormat(locale, { minimumFractionDigits: yPlaces, maximumFractionDigits: yPlaces });
    const yTick = formatY ?? yNf.format;
    const m = { top: yLabel ? 24 : 10, right: 14, bottom: xLabel ? 44 : 26, left: Math.max(...yT.ticks.map((t) => yTick(t).length)) * 6.4 + 12 };
    const plotW = Math.max(0, width - m.left - m.right);
    const xT = ticksIn(x0, x1, Math.max(2, Math.floor(plotW / 76)));
    const xPlaces = decimals(xT.step);
    const xNf = new Intl.NumberFormat(locale, { minimumFractionDigits: xPlaces, maximumFractionDigits: xPlaces });
    const xAt = (v: number) => m.left + ((v - x0) / (x1 - x0 || 1)) * plotW;
    const yAt = (v: number) => m.top + height - ((v - y0) / (y1 - y0 || 1)) * height;
    const radius = (s: number | null) => (s == null || model.sMax === model.sMin ? (sizeKey ? (rMin + rMax) / 2 : 3.5) : rMin + Math.sqrt((s - model.sMin) / (model.sMax - model.sMin)) * (rMax - rMin));

    const off = categories.map((c) => hidden.includes(c.key));
    const paths = Array.from({ length: Math.max(1, categories.length) }, () => "");
    const pts: { px: number; py: number; r: number; row: number }[] = [];
    // A coarse grid over the plot: hover looks in the pointer's cell and its eight neighbours, never at every point.
    const grid = new Map<number, number[]>();
    const cols = Math.ceil((width || 1) / CELL) + 1;
    const fitPts: { x: number; y: number }[] = [];
    rows.forEach((row, k) => {
      if (off[row.c]) return;
      fitPts.push(row);
      const px = xAt(row.x);
      const py = yAt(row.y);
      const r = radius(row.s);
      // Points far outside a zoomed view cost nothing; those straddling the edge are clipped.
      if (px < m.left - 12 || px > m.left + plotW + 12 || py < m.top - 12 || py > m.top + height + 12) return;
      paths[row.c] += marker(shapes[row.c % shapes.length], px, py, r);
      if (px < m.left || px > m.left + plotW || py < m.top || py > m.top + height) return;
      const cell = Math.floor(py / CELL) * cols + Math.floor(px / CELL);
      const bucket = grid.get(cell);
      if (bucket) bucket.push(pts.length);
      else grid.set(cell, [pts.length]);
      pts.push({ px, py, r, row: k });
    });
    const byX = pts.map((_, k) => k).sort((a, b) => pts[a].px - pts[b].px || pts[a].py - pts[b].py);
    const byY = pts.map((_, k) => k).sort((a, b) => pts[b].py - pts[a].py || pts[a].px - pts[b].px);
    const ls = trend ? leastSquares(fitPts) : null;
    return { m, plotW, xAt, yAt, yTicks: yT.ticks, xTicks: xT.ticks, yTick, xTick: formatX ?? xNf.format, paths, pts, grid, cols, byX, byY, ls };
  }, [rows, categories, hidden, model.sMin, model.sMax, x0, x1, y0, y1, width, height, locale, formatX, formatY, xLabel, yLabel, sizeKey, rMin, rMax, trend]);
  const { m, plotW, xAt, yAt, pts, ls } = geo;
  const totalH = height + m.top + m.bottom;
  const n = rows.length;

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const live = pts.length > 0 && !skeleton;
  const drawn = !animated || inView;
  const active = index != null && index < pts.length && live && !brushing ? pts[index] : null;

  // The ring and tooltip ride motion values: sprung after the pointer, jumped for the keyboard.
  const hx = useMotionValue(0);
  const hy = useMotionValue(0);
  const side = useMotionValue(0);
  const tipX = useTransform([hx, side], ([x, s]: number[]) => `calc(${x}px + ${s < 0.5 ? 14 : -14}px - ${s * 100}%)`);
  const tipY = useTransform(hy, (y) => Math.min(Math.max(y - 24, m.top), Math.max(m.top, m.top + height - 96)));
  const wasOn = useRef(false);
  const ax = active?.px ?? null;
  const ay = active?.py ?? null;
  const flip = ax != null && ax > m.left + plotW / 2 ? 1 : 0;
  useEffect(() => {
    if (ax == null || ay == null) {
      wasOn.current = false;
      return;
    }
    side.jump(flip);
    if (!wasOn.current || reduce || keyboard) {
      hx.jump(ax);
      hy.jump(ay);
    } else {
      animate(hx, ax, spring.follow);
      animate(hy, ay, spring.follow);
    }
    wasOn.current = true;
  }, [ax, ay, flip, reduce, keyboard, hx, hy, side]);

  // Zooming: the points layer starts where the brushed region was and grows to fill the plot,
  // so the eye keeps hold of the cluster it picked. One transform on one group, not a re-layout per frame.
  const layer = useRef<SVGGElement>(null);
  const last = useRef<{ x0: number; x1: number; y0: number; y1: number } | null>(null);
  const left = m.left;
  const top = m.top;
  useEffect(() => {
    const from = last.current;
    last.current = { x0, x1, y0, y1 };
    const g = layer.current;
    if (!from || !g || reduce || !plotW || (from.x0 === x0 && from.x1 === x1 && from.y0 === y0 && from.y1 === y1)) return;
    const sx = (x1 - x0) / (from.x1 - from.x0);
    const sy = (y1 - y0) / (from.y1 - from.y0);
    // Past 8× the markers would balloon mid-flight; a jump reads better than that.
    if (!(sx > 0.125 && sx < 8 && sy > 0.125 && sy < 8)) return;
    const dx = left + ((x0 - from.x0) / (from.x1 - from.x0)) * plotW - sx * left;
    const dy = top + ((from.y1 - y1) / (from.y1 - from.y0)) * height - sy * top;
    const run = animate(0, 1, {
      duration: 0.22,
      ease: ease.out,
      onUpdate: (p) => g.setAttribute("transform", `matrix(${sx + (1 - sx) * p} 0 0 ${sy + (1 - sy) * p} ${dx * (1 - p)} ${dy * (1 - p)})`),
    });
    return () => {
      run.stop();
      g.removeAttribute("transform");
    };
  }, [x0, x1, y0, y1, plotW, height, left, top, reduce]);

  const nearest = (px: number, py: number, reach = REACH) => {
    let best: number | null = null;
    let bestD = reach * reach;
    const cx = Math.floor(px / CELL);
    const cy = Math.floor(py / CELL);
    for (let gy = cy - 1; gy <= cy + 1; gy++)
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        const bucket = geo.grid.get(gy * geo.cols + gx);
        if (!bucket) continue;
        for (const k of bucket) {
          const d = (pts[k].px - px) ** 2 + (pts[k].py - py) ** 2;
          if (d < bestD) [best, bestD] = [k, d];
        }
      }
    return best;
  };

  // The brush rectangle is four motion values; React only hears about the drag starting and ending.
  const bx = useMotionValue(0);
  const by = useMotionValue(0);
  const bw = useMotionValue(0);
  const bh = useMotionValue(0);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const local = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const clampX = (x: number) => Math.min(m.left + plotW, Math.max(m.left, x));
  const clampY = (y: number) => Math.min(m.top + height, Math.max(m.top, y));
  const zoomTo = (ax0: number, ax1: number, ay0: number, ay1: number) => {
    const vx = (px: number) => x0 + ((px - m.left) / (plotW || 1)) * (x1 - x0);
    const vy = (py: number) => y1 - ((py - m.top) / (height || 1)) * (y1 - y0);
    setIndex(null);
    setZoom({ x: [vx(ax0), vx(ax1)], y: [vy(ay1), vy(ay0)] });
  };
  const reset = () => {
    setIndex(null);
    setZoom(null);
  };

  const off = (key: string) => hidden.includes(key);
  const toggle = (key: string) => {
    setIndex(null);
    setHidden(off(key) ? hidden.filter((k) => k !== key) : [...hidden, key]);
  };
  const inkOf = (c: number) => (categories[c]?.className ? 1 : inks[Math.min(c, inks.length - 1)]);
  const datum = (k: number) => data[rows[pts[k].row].i];
  const nameOf = (k: number) => (nameKey ? String(datum(k)[nameKey]) : null);
  const readout = (k: number) => {
    const row = rows[pts[k].row];
    return [nameOf(k), categories[row.c]?.label, `${xLabel ?? xKey} ${fx(row.x)}`, `${yLabel ?? yKey} ${fy(row.y)}`, row.s != null ? `${sizeLabel ?? sizeKey} ${fs(row.s)}` : null].filter(Boolean).join(", ");
  };
  const order = index != null && index < pts.length ? geo.byX.indexOf(index) : -1;
  const allHidden = n > 0 && categories.length > 0 && categories.every((c) => off(c.key));
  const r2 = ls ? new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(ls.r2) : null;
  const activeRow = index != null && index < pts.length ? rows[pts[index].row] : null;

  return (
    <div
      ref={root}
      data-slot="scatter-plot"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      data-zoomed={zoom ? "" : undefined}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 flex-col gap-3 text-fg", className)}
      {...rest}
    >
      {(categories.length > 1 || ls) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div role="group" aria-label="Categories" className="-ml-1.5 flex flex-wrap items-center gap-0.5">
            {categories.length > 1 &&
              categories.map((c, ci) => {
                const shown = !off(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={shown}
                    onClick={() => toggle(c.key)}
                    className={cn(
                      "relative flex h-7 select-none items-center gap-1.5 rounded-md px-1.5 text-[12px] outline-none",
                      "transition-[background-color,color,scale] duration-150 hover:bg-hover active:scale-[0.97]",
                      "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
                      "before:absolute before:-inset-x-0.5 before:-inset-y-2 before:content-[''] pointer-fine:before:hidden",
                      shown ? "text-fg-2 hover:text-fg" : "text-fg-4 hover:text-fg-3",
                    )}
                  >
                    <svg width="10" height="10" aria-hidden className={cn("shrink-0 overflow-visible transition-opacity duration-200", c.className ?? "text-fg", !shown && "opacity-30")}>
                      <path d={marker(shapes[ci % shapes.length], 5, 5, 3.6)} fill="currentColor" fillOpacity={inkOf(ci)} />
                    </svg>
                    <span className={cn("transition-[text-decoration-color] duration-200", !shown && "line-through decoration-fg-4")}>{c.label}</span>
                  </button>
                );
              })}
          </div>
          {ls && (
            <div className="flex h-7 items-center gap-1.5 whitespace-nowrap text-[12px] text-fg-2">
              <svg width="14" height="8" aria-hidden className="shrink-0 text-fg">
                <line x1="1" x2="13" y1="6.5" y2="1.5" stroke="currentColor" strokeWidth="1.25" strokeDasharray="4 2.5" strokeOpacity="0.7" />
              </svg>
              Trend
              <span className="text-fg-3 tabular">r² {r2}</span>
            </div>
          )}
        </div>
      )}

      <div
        ref={measure}
        role={live ? "slider" : "img"}
        aria-label={label}
        aria-describedby={descId}
        aria-valuemin={live ? 1 : undefined}
        aria-valuemax={live ? pts.length : undefined}
        aria-valuenow={live ? Math.max(1, order + 1) : undefined}
        aria-valuetext={live ? (index != null && index < pts.length ? readout(index) : `${pts.length} points`) : undefined}
        tabIndex={live || zoom ? 0 : undefined}
        className={cn(
          "relative w-full touch-pan-y select-none rounded-md outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-fg-3",
          zoomable && live && "cursor-crosshair",
        )}
        style={{ height: totalH }}
        onPointerDown={(e) => {
          if (!live) return;
          const p = local(e);
          setKeyboard(false);
          if (e.pointerType === "touch") {
            // Touch keeps the page scrollable: a tap picks the nearest point, and the button zooms back out.
            setIndex(nearest(p.x, p.y, 40));
            return;
          }
          if (!zoomable || e.button !== 0 || p.x < m.left || p.x > m.left + plotW || p.y < m.top || p.y > m.top + height) return;
          drag.current = { ...p, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!live) return;
          const p = local(e);
          const d = drag.current;
          if (d) {
            if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) < 4) return;
            if (!d.moved) {
              d.moved = true;
              setBrushing(true);
            }
            const [ex, ey] = [clampX(p.x), clampY(p.y)];
            bx.set(Math.min(d.x, ex));
            by.set(Math.min(d.y, ey));
            bw.set(Math.abs(ex - d.x));
            bh.set(Math.abs(ey - d.y));
            return;
          }
          if (e.pointerType !== "mouse") return;
          setKeyboard(false);
          setIndex(nearest(p.x, p.y));
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          if (!d.moved) return;
          setBrushing(false);
          const p = local(e);
          const [ex, ey] = [clampX(p.x), clampY(p.y)];
          // A sliver is a slip of the hand, not a request to zoom.
          if (Math.abs(ex - d.x) > 8 && Math.abs(ey - d.y) > 8) zoomTo(Math.min(d.x, ex), Math.max(d.x, ex), Math.min(d.y, ey), Math.max(d.y, ey));
        }}
        onPointerCancel={() => {
          drag.current = null;
          setBrushing(false);
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && !drag.current && setIndex(null)}
        onDoubleClick={() => zoom && reset()}
        onFocus={(e) => {
          if (live && e.target === e.currentTarget && e.currentTarget.matches(":focus-visible")) {
            setKeyboard(true);
            setIndex(geo.byX[0]);
          }
        }}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setIndex(null)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Escape") {
            if (index != null) setIndex(null);
            else if (zoom) reset();
            else return;
            e.preventDefault();
            return;
          }
          if (!live) return;
          // + zooms in around the point in focus: the keyboard's answer to dragging a rectangle.
          if ((e.key === "+" || e.key === "=") && zoomable && active) {
            e.preventDefault();
            zoomTo(active.px - plotW / 4, active.px + plotW / 4, active.py - height / 4, active.py + height / 4);
            return;
          }
          if ((e.key === "-" || e.key === "0") && zoom) {
            e.preventDefault();
            reset();
            return;
          }
          const vertical = e.key === "ArrowUp" || e.key === "ArrowDown";
          const list = vertical ? geo.byY : geo.byX;
          const at = index != null ? list.indexOf(index) : -1;
          const to =
            e.key === "ArrowRight" || e.key === "ArrowUp"
              ? Math.min(list.length - 1, at + 1)
              : e.key === "ArrowLeft" || e.key === "ArrowDown"
                ? Math.max(0, at - 1)
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? list.length - 1
                    : undefined;
          if (to == null) return;
          e.preventDefault();
          setKeyboard(true);
          setIndex(list[to]);
        }}
      >
        <span id={descId} className="sr-only">
          {n
            ? `${pts.length} points${zoom ? " in the zoomed range" : ""}. Arrow keys move between points${zoomable ? ", plus zooms in on the current point, Escape zooms out" : ""}.${ls ? ` Trend r squared ${r2}.` : ""}`
            : emptyLabel}
        </span>
        {width > 0 && (
          <>
            <svg width={width} height={totalH} aria-hidden className={cn("block overflow-visible transition-opacity duration-200", loading && n > 0 && "opacity-50")}>
              <defs>
                <clipPath id={clip}>
                  <rect x={m.left} y={m.top} width={plotW} height={height} />
                </clipPath>
              </defs>
              <AnimatePresence initial={false}>
                {geo.yTicks.map((t) => {
                  const y = Math.round(yAt(t)) + 0.5;
                  return (
                    <motion.line key={`y${t}`} x1={m.left} x2={m.left + plotW} y1={y} y2={y} className="stroke-line" strokeWidth={1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} />
                  );
                })}
                {geo.xTicks.map((t) => {
                  const x = Math.round(xAt(t)) + 0.5;
                  return (
                    <motion.line key={`x${t}`} y1={m.top} y2={m.top + height} x1={x} x2={x} className="stroke-line" strokeWidth={1} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} />
                  );
                })}
              </AnimatePresence>
              <path d={`M${m.left + 0.5} ${m.top}V${m.top + height + 0.5}H${m.left + plotW}`} fill="none" className="stroke-line-2" strokeWidth={1} />

              {skeleton && (
                <g className="fill-fg/[0.08] motion-safe:animate-pulse-soft">
                  {Array.from({ length: 28 }, (_, i) => (
                    <circle key={i} r={3.5} cx={m.left + plotW * (0.08 + ((i * 37) % 85) / 100)} cy={m.top + height * (0.85 - (((i * 37) % 85) / 100) * 0.7 + (((i * 53) % 30) - 15) / 100)} />
                  ))}
                </g>
              )}

              <g clipPath={`url(#${clip})`} style={{ pointerEvents: "none" }}>
                <motion.g initial={false} animate={{ opacity: drawn ? 1 : 0 }} transition={{ duration: reduce ? 0.15 : 0.3 }}>
                  <g ref={layer}>
                    {geo.paths.map((d, ci) => (
                      <path key={categories[ci]?.key ?? "all"} d={d} className={categories[ci]?.className ?? "text-fg"} fill="currentColor" fillOpacity={inkOf(ci)} />
                    ))}
                    {ls && (
                      <motion.path
                        key={`${x0}:${x1}:${y0}:${y1}`}
                        d={`M${f(xAt(x0))} ${f(yAt(ls.intercept + ls.slope * x0))}L${f(xAt(x1))} ${f(yAt(ls.intercept + ls.slope * x1))}`}
                        fill="none"
                        className="stroke-fg/70"
                        strokeWidth={1.25}
                        strokeDasharray="5 3"
                        initial={false}
                        animate={{ opacity: drawn ? 1 : 0 }}
                        transition={{ duration: reduce ? 0 : 0.4, ease: ease.out, delay: reduce || !animated ? 0 : 0.1 }}
                      />
                    )}
                  </g>
                </motion.g>
              </g>

              {/* The point in focus: hairlines out to both axes and a ring that keeps clear of the marker. */}
              <motion.g initial={false} animate={{ opacity: active ? 1 : 0 }} transition={{ duration: 0.1 }} style={{ pointerEvents: "none" }}>
                <motion.line x1={m.left} x2={hx} y1={hy} y2={hy} className="stroke-fg/25" strokeWidth={1} strokeDasharray="2 3" />
                <motion.line x1={hx} x2={hx} y1={hy} y2={m.top + height} className="stroke-fg/25" strokeWidth={1} strokeDasharray="2 3" />
                <motion.circle cx={hx} cy={hy} r={(active?.r ?? 3.5) + 4} fill="none" className="stroke-fg" strokeWidth={1.5} />
              </motion.g>

              <motion.rect
                x={bx}
                y={by}
                width={bw}
                height={bh}
                rx={2}
                className="fill-fg/[0.07] stroke-fg-3"
                strokeWidth={1}
                initial={false}
                animate={{ opacity: brushing ? 1 : 0 }}
                transition={{ duration: brushing ? 0 : 0.12 }}
                style={{ pointerEvents: "none" }}
              />
            </svg>

            <div aria-hidden className="pointer-events-none absolute inset-0 text-2xs text-fg-3 tabular">
              {!skeleton &&
                n > 0 &&
                geo.yTicks.map((t) => (
                  <span key={t} className="absolute left-0 -translate-y-1/2 whitespace-nowrap pr-2 text-right" style={{ width: m.left, top: yAt(t) }}>
                    {geo.yTick(t)}
                  </span>
                ))}
              {!skeleton &&
                n > 0 &&
                geo.xTicks.map((t) => (
                  <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap text-[11px]" style={{ left: xAt(t), top: m.top + height + 8 }}>
                    {geo.xTick(t)}
                  </span>
                ))}
              {yLabel && <span className="absolute left-0 top-0 whitespace-nowrap text-[11px] leading-[14px] text-fg-2">{yLabel}</span>}
              {xLabel && (
                <span className="absolute whitespace-nowrap text-right text-[11px] leading-[14px] text-fg-2" style={{ right: m.right, bottom: 0 }}>
                  {xLabel}
                </span>
              )}
            </div>

            {(empty || allHidden) && (
              <div className="absolute grid place-items-center text-[12.5px] text-fg-3" style={{ left: m.left, top: m.top, width: plotW, height }}>
                {empty ? <span role="status">{emptyLabel}</span> : <span>All categories are hidden</span>}
              </div>
            )}

            <AnimatePresence>
              {zoom && (
                <motion.button
                  key="reset"
                  type="button"
                  onClick={reset}
                  onPointerDown={(e) => e.stopPropagation()}
                  onDoubleClick={(e) => e.stopPropagation()}
                  className="absolute flex h-6 cursor-default items-center gap-1 rounded-md border border-line-2 bg-raised px-2 text-[11.5px] font-medium text-fg-2 shadow-[var(--shadow)] outline-none transition-[background-color,border-color,color] duration-150 hover:border-fg-4 hover:bg-hover hover:text-fg focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 before:absolute before:-inset-2.5 before:content-[''] pointer-fine:before:hidden"
                  style={{ right: m.right + 6, top: m.top + 6, transformOrigin: "top right" }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  transition={{ duration: 0.14, ease: ease.out }}
                >
                  Reset zoom
                </motion.button>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {active && activeRow && index != null && (
                <motion.div
                  key="tip"
                  className="pointer-events-none absolute left-0 top-0 z-(--z-tooltip)"
                  style={{ x: tipX, y: tipY }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.12 }}
                >
                  <div className="min-w-[140px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    {(nameKey || categories.length > 0) && (
                      <div className="mb-1.5 flex items-center gap-1.5 whitespace-nowrap text-[11.5px] text-fg-2">
                        {categories.length > 0 && (
                          <svg width="10" height="10" aria-hidden className={cn("shrink-0 overflow-visible", categories[activeRow.c]?.className ?? "text-fg")}>
                            <path d={marker(shapes[activeRow.c % shapes.length], 5, 5, 3.6)} fill="currentColor" fillOpacity={Math.max(0.5, inkOf(activeRow.c))} />
                          </svg>
                        )}
                        {nameKey && <span className="font-mono text-[11px] font-medium text-fg">{nameOf(index)}</span>}
                        {categories[activeRow.c] && <span>{categories[activeRow.c].label}</span>}
                      </div>
                    )}
                    <div className="flex flex-col gap-1 text-[12px]">
                      {[
                        [xLabel ?? xKey, fx(activeRow.x)],
                        [yLabel ?? yKey, fy(activeRow.y)],
                        ...(activeRow.s != null ? [[sizeLabel ?? sizeKey ?? "", fs(activeRow.s)]] : []),
                      ].map(([term, value]) => (
                        <div key={term} className="flex items-center gap-2 whitespace-nowrap">
                          <span className="flex-1 text-fg-2">{term}</span>
                          <span className="pl-3 font-medium text-fg tabular">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {/* The same points as a table, for screen readers and anything that reads the DOM instead of the picture. */}
      {n > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              {nameKey && <th scope="col">{nameKey}</th>}
              {categoryKey && <th scope="col">{categoryKey}</th>}
              <th scope="col">{xLabel ?? xKey}</th>
              <th scope="col">{yLabel ?? yKey}</th>
              {sizeKey && <th scope="col">{sizeLabel ?? sizeKey}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.i}>
                {nameKey && <th scope="row">{String(data[r.i][nameKey])}</th>}
                {categoryKey && <td>{categories[r.c]?.label}</td>}
                <td>{fx(r.x)}</td>
                <td>{fy(r.y)}</td>
                {sizeKey && <td>{r.s == null ? "" : fs(r.s)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
