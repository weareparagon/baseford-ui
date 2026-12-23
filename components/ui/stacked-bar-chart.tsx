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

/** Round tick values that cover [min, max], always including zero: bars are read from their baseline. */
function niceTicks(min: number, max: number, count = 4) {
  const lo0 = Math.min(0, min);
  let hi0 = Math.max(0, max);
  if (hi0 === lo0) hi0 = lo0 + 1;
  const raw = (hi0 - lo0) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  const lo = Math.floor(lo0 / step) * step;
  const hi = Math.ceil(hi0 / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v / step) * step);
  return ticks;
}

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

// Series share one ink, stepped by opacity. Override per series with className (e.g. "text-danger").
const inks = [0.9, 0.52, 0.3, 0.16];

type Box = { x: number; y: number; width: number; height: number };
type Seg = { key: string; si: number; on: boolean; value: number; box: Box; flat: Box };

/** Every rectangle for one render, in pixels. `flat` is the same segment collapsed onto the baseline. */
function layoutBars<T extends Record<string, unknown>>(o: {
  data: T[];
  series: StackedBarSeries[];
  hidden: string[];
  vertical: boolean;
  grouped: boolean;
  width: number;
  height: number;
  rowHeight: number;
  endLabels: boolean;
  categories: string[];
  fmt: (v: number) => string;
}) {
  const { data, series, hidden, vertical, grouped, width, height, rowHeight, fmt } = o;
  const on = series.map((s) => !hidden.includes(s.key));
  const vals = data.map((d) => series.map((s) => num(d[s.key])));
  // A stack only adds up for positive quantities; grouped bars may dip below zero.
  const totals = vals.map((row) => row.reduce((sum, v, si) => sum + (on[si] ? Math.max(0, v) : 0), 0));
  let lo = 0;
  let hi = 0;
  if (grouped) vals.forEach((row) => row.forEach((v, si) => on[si] && ([lo, hi] = [Math.min(lo, v), Math.max(hi, v)])));
  else for (const t of totals) hi = Math.max(hi, t);
  const ticks = niceTicks(lo, hi || 1, vertical ? 4 : 3);
  const t0 = ticks[0];
  const t1 = ticks[ticks.length - 1];

  // Gutters are estimated from the longest label rather than measured.
  const tickWidth = Math.max(...ticks.map((t) => fmt(t).length)) * 6.4 + 10;
  const catWidth = vertical ? 0 : Math.min(Math.max(4, ...o.categories.map((c) => c.length)) * 6.6 + 14, width * 0.36);
  const endWidth = !vertical && o.endLabels ? Math.max(3, ...(grouped ? vals.flat() : totals).map((v) => fmt(v).length)) * 6.6 + 10 : 0;
  const m = vertical ? { top: o.endLabels ? 20 : 10, right: 4, bottom: 26, left: tickWidth } : { top: 4, right: endWidth + 4, bottom: 22, left: catWidth };
  const plotH = vertical ? height : (data.length || 5) * rowHeight;
  const plotW = Math.max(0, width - m.left - m.right);
  const scale = (v: number) => {
    const p = (v - t0) / (t1 - t0 || 1);
    return vertical ? m.top + plotH - p * plotH : m.left + p * plotW;
  };
  const baseline = scale(0);
  const bandSize = (vertical ? plotW : plotH) / Math.max(1, data.length);
  const bandStart = (i: number) => (vertical ? m.left : m.top) + i * bandSize;
  // Bars never fill the band: the rest is air. Grouped bars split the room between the visible series.
  const slots = grouped ? Math.max(1, on.filter(Boolean).length) : 1;
  const thick = Math.max(2, Math.min(vertical ? (grouped ? 20 : 36) : grouped ? 12 : 18, (bandSize * (grouped ? 0.78 : 0.62)) / slots));
  const groupThick = thick * slots + (slots - 1);
  // Along the value axis from a to b, across the band from b0 for t pixels.
  const box = (b0: number, t: number, a: number, b: number): Box =>
    vertical ? { x: b0, width: t, y: Math.min(a, b), height: Math.abs(b - a) } : { y: b0, height: t, x: Math.min(a, b), width: Math.abs(b - a) };
  const dir = vertical ? -1 : 1;

  const segs: Seg[][] = vals.map((row, i) => {
    const g0 = bandStart(i) + bandSize / 2 - groupThick / 2;
    if (grouped) {
      let slot = 0;
      return series.map((s, si) => {
        const b0 = g0 + slot * (thick + 1);
        if (on[si]) slot++;
        const t = on[si] ? thick : 0;
        return { key: s.key, si, on: on[si], value: row[si], box: box(b0, t, baseline, scale(on[si] ? row[si] : 0)), flat: box(b0, t, baseline, baseline) };
      });
    }
    let acc = 0;
    return series.map((s, si) => {
      const v = on[si] ? Math.max(0, row[si]) : 0;
      const from = scale(acc);
      acc += v;
      const to = scale(acc);
      // The 1px gap that separates segments is real space, taken from the segment further out,
      // so whatever surface the chart sits on shows through. No borders to tune per theme.
      const start = v > 0 && acc - v > 0 && Math.abs(to - from) > 2 ? from + dir : from;
      return { key: s.key, si, on: on[si], value: row[si], box: box(g0, thick, start, to), flat: box(g0, thick, baseline, baseline) };
    });
  });
  // Where each bar ends on the value axis, for totals and the tooltip.
  const ends = vals.map((row, i) => (grouped ? scale(Math.max(0, ...row.filter((_, si) => on[si]))) : scale(totals[i])));
  return { on, ticks, m, plotW, plotH, scale, baseline, bandSize, bandStart, thick, groupThick, segs, totals, ends };
}

export type StackedBarSeries = {
  /** The field in each datum that holds this series' value. */
  key: string;
  label: string;
  /** Text-color class for this series' ink, e.g. "text-danger". Defaults to the foreground at a stepped opacity. */
  className?: string;
  /** Hatch marks a series apart by texture as well as shade: unplanned, forecast, out of scope. */
  pattern?: "solid" | "hatch";
};

export type StackedBarChartProps<T extends Record<string, unknown>> = Omit<React.ComponentProps<"div">, "children"> & {
  data: T[];
  /** The field that names each bar: a line, a week, an office. */
  categoryKey: keyof T & string;
  /** Closest to the baseline first. */
  series: StackedBarSeries[];
  /** Names the chart for screen readers. */
  label: string;
  /** vertical draws columns up from the x axis; horizontal draws rows. */
  layout?: "vertical" | "horizontal";
  /** Side-by-side bars instead of a stack, for comparing series rather than totals. */
  grouped?: boolean;
  /** Plot height in pixels for vertical charts. Horizontal charts grow with their rows. */
  height?: number;
  /** Row height in pixels for horizontal charts. */
  rowHeight?: number;
  /** Print each stack's total at its end. */
  totals?: boolean;
  /** Print a segment's value inside it when it fits. */
  segmentLabels?: boolean;
  formatValue?: (value: number) => string;
  formatCategory?: (category: string) => string;
  locale?: string;
  /** Series keys hidden by the legend (controlled). */
  hidden?: string[];
  defaultHidden?: string[];
  onHiddenChange?: (hidden: string[]) => void;
  /** A toggling key above the plot. Defaults on when there is more than one series. */
  legend?: boolean;
  /** Segments become pressable: a click, Enter or Space calls this. Without a segment in focus, seriesKey is null. */
  onSegmentClick?: (datum: T, seriesKey: string | null, index: number) => void;
  /** Loading: a skeleton with no data, or the last data dimmed while it refreshes. */
  loading?: boolean;
  emptyLabel?: string;
  /** Grow the bars from the baseline the first time the chart scrolls into view. */
  animated?: boolean;
};

type Hit = { i: number; si: number | null };

export function StackedBarChart<T extends Record<string, unknown>>({
  data,
  categoryKey,
  series,
  label,
  layout = "vertical",
  grouped = false,
  height = 220,
  rowHeight = 30,
  totals: totalsProp = true,
  segmentLabels = true,
  formatValue,
  formatCategory,
  locale: localeProp,
  hidden: hiddenProp,
  defaultHidden = [],
  onHiddenChange,
  legend,
  onSegmentClick,
  loading = false,
  emptyLabel = "No data for this period",
  animated = true,
  className,
  ...rest
}: StackedBarChartProps<T>) {
  const vertical = layout === "vertical";
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [hidden, setHidden] = useControllableState({ value: hiddenProp, defaultValue: defaultHidden, onChange: onHiddenChange });
  const [hover, setHover] = useState<Hit | null>(null);
  const [focus, setFocus] = useState<Hit | null>(null);
  const [emphasis, setEmphasis] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [rover, setRover] = useState(0);
  const uid = useId();
  const tooltipId = useId();

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const pct = useMemo(() => {
    const pf = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
    return (v: number) => pf.format(v);
  }, [locale]);
  const categories = useMemo(
    () => data.map((d) => (formatCategory ? formatCategory(String(d[categoryKey])) : String(d[categoryKey]))),
    [data, categoryKey, formatCategory],
  );
  const endLabels = totalsProp && (!grouped || !vertical);

  const { on, ticks, m, plotW, plotH, scale, baseline, bandSize, bandStart, thick, groupThick, segs, totals, ends } = useMemo(
    () => layoutBars({ data, series, hidden, vertical, grouped, width, height, rowHeight, endLabels, categories, fmt }),
    [data, series, hidden, vertical, grouped, width, height, rowHeight, endLabels, categories, fmt],
  );
  const n = data.length;
  const totalH = plotH + m.top + m.bottom;
  const visibleCount = on.filter(Boolean).length;

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const allHidden = n > 0 && visibleCount === 0;
  const live = n > 0 && !allHidden;
  const grown = !animated || inView;
  // The first grow is one eased move; every later change springs from wherever it is.
  const [settled, setSettled] = useState(!animated);
  useEffect(() => {
    if (!grown || settled) return;
    const t = window.setTimeout(() => setSettled(true), 420);
    return () => window.clearTimeout(t);
  }, [grown, settled]);
  const flow = reduce ? { duration: 0 } : settled ? spring.soft : { duration: 0.35, ease: ease.out };

  const keyboard = focus != null && hover == null;
  const active = hover ?? focus;
  const activeI = active && active.i < n ? active.i : null;
  const activeS = activeI != null && active?.si != null && on[active.si] ? active.si : null;

  // One listener on the plot finds the band, then the segment under the pointer by arithmetic.
  const hitAt = (e: React.PointerEvent | React.MouseEvent): Hit | null => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const i = Math.floor(((vertical ? px - m.left : py - m.top) as number) / bandSize);
    if (i < 0 || i >= n) return null;
    const s = segs[i].find((g) => g.on && px >= g.box.x - 1 && px <= g.box.x + g.box.width + 1 && py >= g.box.y - 1 && py <= g.box.y + g.box.height + 1);
    return { i, si: s ? s.si : null };
  };
  const point = (hit: Hit | null) => setHover((h) => (h?.i === hit?.i && h?.si === hit?.si ? h : hit));

  // A tap pins the tooltip on touch; the next tap outside the chart lets it go.
  useEffect(() => {
    if (!pinned) return;
    const off = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setPinned(false);
        setHover(null);
      }
    };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [pinned]);

  // Tooltip anchor. Columns: beside the bar, on the side with more room, so it never
  // covers the bar it describes. Rows: above the row, at the bar's end.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const ts = useMotionValue(0);
  const tipLeft = useTransform(tx, (v) => `${v}px`);
  const tipTop = useTransform(ty, (v) => `${v}px`);
  const tipShift = useTransform(ts, (v) => `${-v * 100}%`);
  const tipVisible = activeI != null && live && !skeleton;
  let ax: number | null = null;
  let ay: number | null = null;
  let as: number | null = null;
  if (tipVisible && activeI != null) {
    const c = bandStart(activeI) + bandSize / 2;
    if (vertical) {
      const right = c < width / 2;
      [ax, ay, as] = [right ? c + groupThick / 2 + 10 : c - groupThick / 2 - 10, m.top, right ? 0 : 1];
    } else {
      const x = Math.min(Math.max(ends[activeI], baseline), width);
      [ax, ay, as] = [x, c - groupThick / 2 - 6, Math.min(1, Math.max(0, x / (width || 1)))];
    }
  }
  const wasVisible = useRef(false);
  useEffect(() => {
    if (ax == null || ay == null || as == null) {
      wasVisible.current = false;
      return;
    }
    // The first appearance lands in place; after that it glides between bars. Keys jump.
    if (!wasVisible.current || reduce || keyboard) {
      tx.jump(ax);
      ty.jump(ay);
      ts.jump(as);
    } else {
      animate(tx, ax, spring.follow);
      animate(ty, ay, spring.follow);
      animate(ts, as, spring.follow);
    }
    wasVisible.current = true;
  }, [ax, ay, as, reduce, keyboard, tx, ty, ts]);

  const toggle = (key: string) => {
    const hiding = !hidden.includes(key);
    setHidden(hiding ? [...hidden, key] : hidden.filter((k) => k !== key));
    setEmphasis(hiding ? null : key);
  };
  const inkOf = (si: number) => (series[si]?.className ? 1 : inks[Math.min(si, inks.length - 1)]);
  const describe = (i: number) => {
    const parts = series.filter((_, si) => on[si]).map((s) => `${s.label} ${fmt(num(data[i][s.key]))}`);
    if (!grouped && visibleCount > 1) parts.push(`total ${fmt(totals[i])}`);
    return `${categories[i]}: ${parts.join(", ")}`;
  };
  const announce =
    keyboard && activeI != null && activeS != null
      ? `${series[activeS].label}: ${fmt(segs[activeI][activeS].value)}${!grouped && totals[activeI] ? `, ${pct(Math.max(0, segs[activeI][activeS].value) / totals[activeI])} of ${categories[activeI]}` : ""}`
      : "";

  // How much a segment recedes: the hovered segment stays full, its series elsewhere steps back, everything else further.
  const dimOf = (i: number, si: number) => {
    if (activeI != null && activeS != null) return i === activeI && si === activeS ? 1 : si === activeS ? 0.55 : 0.25;
    if (activeI != null) return i === activeI ? 1 : 0.4;
    if (emphasis != null && !hidden.includes(emphasis)) return series[si].key === emphasis ? 1 : 0.25;
    return 1;
  };

  // Category labels thin out when they'd collide: every 2nd, 3rd… label.
  const labelEvery = vertical ? Math.max(1, Math.ceil((Math.max(1, ...categories.map((c) => c.length)) * 6.4 + 12) / Math.max(bandSize, 1))) : 1;

  const onKey = (e: React.KeyboardEvent, i: number) => {
    // Along the category axis the arrows change bars; across it they walk the segments of this bar.
    const along = vertical ? { ArrowRight: 1, ArrowLeft: -1 } : { ArrowDown: 1, ArrowUp: -1 };
    const across = vertical ? { ArrowUp: 1, ArrowDown: -1 } : { ArrowRight: 1, ArrowLeft: -1 };
    const step = along[e.key as keyof typeof along] as number | undefined;
    const walk = across[e.key as keyof typeof across] as number | undefined;
    let to: number | undefined;
    if (step) to = Math.min(n - 1, Math.max(0, i + step));
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    else if (walk) {
      e.preventDefault();
      const order = series.map((_, si) => si).filter((si) => on[si]);
      const at = focus?.si != null ? order.indexOf(focus.si) : -1;
      const next = at < 0 ? (walk > 0 ? 0 : order.length - 1) : at + walk;
      // Walking off either end returns to the whole bar.
      setFocus({ i, si: next < 0 || next >= order.length ? null : order[next] });
      return;
    } else if ((e.key === "Enter" || e.key === " ") && onSegmentClick) {
      e.preventDefault();
      onSegmentClick(data[i], focus?.si != null ? series[focus.si].key : null, i);
      return;
    } else if (e.key === "Escape") {
      setFocus(null);
      return;
    }
    if (to == null) return;
    e.preventDefault();
    e.currentTarget.parentElement?.querySelector<SVGElement>(`[data-index="${to}"]`)?.focus();
  };
  const tabbable = Math.min(rover, Math.max(0, n - 1));
  const hatch = (si: number) => `${uid}h${si}`;
  const focusBox = focus && focus.i < n && focus.si != null && on[focus.si] ? segs[focus.i][focus.si].box : null;

  return (
    <div
      ref={root}
      data-slot="stacked-bar-chart"
      data-layout={layout}
      data-mode={grouped ? "grouped" : "stacked"}
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 select-none flex-col gap-3 text-fg", className)}
      {...rest}
    >
      {(legend ?? series.length > 1) && (
        <div role="group" aria-label="Series" className="-ml-1.5 flex flex-wrap items-center gap-0.5">
          {series.map((s, si) => {
            const shown = !hidden.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={shown}
                onClick={() => toggle(s.key)}
                onPointerEnter={(e) => e.pointerType === "mouse" && shown && setEmphasis(s.key)}
                onPointerLeave={() => setEmphasis(null)}
                onFocus={() => shown && setEmphasis(s.key)}
                onBlur={() => setEmphasis(null)}
                className={cn(
                  "relative flex h-7 select-none items-center gap-1.5 rounded-md px-1.5 text-[12px] outline-none",
                  "transition-[background-color,color,scale] duration-150 hover:bg-hover active:scale-[0.97]",
                  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
                  "before:absolute before:-inset-x-0.5 before:-inset-y-2 before:content-[''] pointer-fine:before:hidden",
                  shown ? "text-fg-2 hover:text-fg" : "text-fg-4 hover:text-fg-3",
                )}
              >
                <svg width="9" height="9" aria-hidden className={cn("shrink-0 transition-opacity duration-200", s.className ?? "text-fg", !shown && "opacity-30")}>
                  <rect width="9" height="9" rx="1.5" fill="currentColor" fillOpacity={s.pattern === "hatch" ? inkOf(si) * 0.3 : inkOf(si)} />
                  {s.pattern === "hatch" && <path d="M-1 4 4 -1M-1 8.5 8.5 -1M3.5 10 10 3.5" stroke="currentColor" strokeWidth="1.25" strokeOpacity={Math.max(0.55, inkOf(si))} />}
                </svg>
                <span className={cn("transition-[text-decoration-color] duration-200", !shown && "line-through decoration-fg-4")}>{s.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <div ref={measure} className="relative w-full" style={{ height: totalH }}>
        {width > 0 && (
          <>
            <svg
              width={width}
              height={totalH}
              role="group"
              aria-label={label}
              aria-roledescription={grouped ? "grouped bar chart" : "stacked bar chart"}
              className={cn("block overflow-visible transition-opacity duration-200", loading && n > 0 && "opacity-50", onSegmentClick && activeI != null && "cursor-pointer")}
              onPointerMove={(e) => {
                if (!live || skeleton) return;
                if (e.pointerType === "mouse" || !pinned) point(hitAt(e));
              }}
              onPointerDown={(e) => {
                if (e.pointerType === "mouse" || !live || skeleton) return;
                point(hitAt(e));
                setPinned(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setHover(null);
              }}
              onClick={(e) => {
                const hit = onSegmentClick && live ? hitAt(e) : null;
                if (hit) onSegmentClick?.(data[hit.i], hit.si != null ? series[hit.si].key : null, hit.i);
              }}
            >
              <defs>
                {series.map((s, si) =>
                  s.pattern === "hatch" ? (
                    <pattern key={s.key} id={hatch(si)} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)" className={s.className ?? "text-fg"}>
                      <rect width="1.5" height="5" fill="currentColor" fillOpacity={Math.max(0.55, inkOf(si))} />
                    </pattern>
                  ) : null,
                )}
              </defs>
              {/* Grid: hairlines at each tick, the zero line one step stronger. Ticks move with the bars when the scale changes. */}
              <g aria-hidden>
                <AnimatePresence initial={false}>
                  {ticks.map((t) => {
                    const p = Math.round(scale(t)) + 0.5;
                    const at = vertical ? { y1: p, y2: p } : { x1: p, x2: p };
                    return (
                      <motion.line
                        key={`${layout}${t}`}
                        {...(vertical ? { x1: m.left, x2: width - m.right } : { y1: m.top, y2: m.top + plotH })}
                        className={t === 0 ? "stroke-line-2" : "stroke-line"}
                        strokeWidth={1}
                        initial={{ opacity: 0, ...at }}
                        animate={{ opacity: 1, ...at }}
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        transition={reduce ? { duration: 0 } : spring.soft}
                      />
                    );
                  })}
                </AnimatePresence>
              </g>

              {skeleton && (
                <g aria-hidden className="motion-safe:animate-pulse-soft">
                  {Array.from({ length: vertical ? 6 : 5 }, (_, i) => {
                    const count = vertical ? 6 : 5;
                    const size = (vertical ? plotW : plotH) / count;
                    const t = Math.min(vertical ? 36 : 18, size * 0.62);
                    const b0 = (vertical ? m.left : m.top) + i * size + size / 2 - t / 2;
                    const len = [0.5, 0.72, 0.4, 0.84, 0.6, 0.66][i] * (vertical ? plotH : plotW) * 0.9;
                    return vertical ? (
                      <rect key={i} x={b0} y={baseline - len} width={t} height={len} rx={1.5} className="fill-fg/[0.06]" />
                    ) : (
                      <rect key={i} x={baseline} y={b0} width={len} height={t} rx={1.5} className="fill-fg/[0.06]" />
                    );
                  })}
                </g>
              )}

              {segs.map((row, i) => (
                <g
                  key={String(data[i][categoryKey])}
                  data-index={i}
                  tabIndex={i === tabbable ? 0 : -1}
                  role={onSegmentClick ? "button" : "img"}
                  aria-label={describe(i)}
                  aria-describedby={activeI === i ? tooltipId : undefined}
                  className="outline-none"
                  onFocus={(e) => {
                    setRover(i);
                    if ((e.currentTarget as Element).matches(":focus-visible")) setFocus({ i, si: null });
                  }}
                  onBlur={() => setFocus(null)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  {/* The hit area is the whole band, not just the painted bar. */}
                  <rect
                    x={vertical ? bandStart(i) : m.left}
                    y={vertical ? m.top : bandStart(i)}
                    width={vertical ? bandSize : plotW}
                    height={vertical ? plotH : bandSize}
                    fill="transparent"
                  />
                  {focus?.i === i && (
                    <rect
                      aria-hidden
                      x={vertical ? bandStart(i) + 2 : m.left - 4}
                      y={vertical ? m.top - 4 : bandStart(i) + 1}
                      width={Math.max(0, vertical ? bandSize - 4 : plotW + 8)}
                      height={Math.max(0, vertical ? plotH + 8 : bandSize - 2)}
                      rx={4}
                      fill="none"
                      className="stroke-fg-3"
                      strokeWidth={1}
                    />
                  )}
                  {row.map((s) => {
                    const striped = series[s.si].pattern === "hatch";
                    const to = grown ? s.box : s.flat;
                    return (
                      <g key={s.key} aria-hidden className="transition-opacity duration-150" style={{ opacity: s.on ? dimOf(i, s.si) : 0 }}>
                        <motion.rect
                          rx={1.5}
                          className={series[s.si].className ?? "text-fg"}
                          fill="currentColor"
                          fillOpacity={striped ? inkOf(s.si) * 0.3 : inkOf(s.si)}
                          initial={false}
                          animate={to}
                          transition={flow}
                        />
                        {striped && <motion.rect rx={1.5} fill={`url(#${hatch(s.si)})`} initial={false} animate={to} transition={flow} />}
                      </g>
                    );
                  })}
                </g>
              ))}

              {/* The segment the keyboard is on gets its own ring, clear of the 1px gaps. */}
              {focusBox && (
                <rect
                  aria-hidden
                  x={focusBox.x - 2.5}
                  y={focusBox.y - 2.5}
                  width={focusBox.width + 5}
                  height={focusBox.height + 5}
                  rx={3}
                  fill="none"
                  className="pointer-events-none stroke-fg"
                  strokeWidth={1}
                />
              )}
            </svg>

            {/* Text is HTML so it inherits the type, truncates, and never scales with the SVG. */}
            <div aria-hidden className="pointer-events-none absolute inset-0 text-2xs text-fg-3 tabular">
              <AnimatePresence initial={false}>
                {live &&
                  ticks.map((t) => (
                    <motion.span
                      key={`${layout}${t}`}
                      className={cn("absolute whitespace-nowrap", vertical ? "left-0 -translate-y-1/2 pr-2 text-right" : "-translate-x-1/2")}
                      style={vertical ? { width: m.left } : { top: m.top + plotH + 6 }}
                      initial={{ opacity: 0, ...(vertical ? { top: scale(t) } : { left: scale(t) }) }}
                      animate={{ opacity: 1, ...(vertical ? { top: scale(t) } : { left: scale(t) }) }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      transition={reduce ? { duration: 0 } : spring.soft}
                    >
                      {fmt(t)}
                    </motion.span>
                  ))}
              </AnimatePresence>

              {!skeleton &&
                categories.map((c, i) => {
                  if (vertical && i % labelEvery !== 0) return null;
                  const lit = activeI === i;
                  return vertical ? (
                    <span
                      key={i}
                      className={cn("absolute -translate-x-1/2 truncate text-center text-[11px] transition-colors duration-150", lit ? "text-fg" : "text-fg-3")}
                      style={{ left: bandStart(i) + bandSize / 2, top: m.top + plotH + 8, maxWidth: bandSize * labelEvery }}
                    >
                      {c}
                    </span>
                  ) : (
                    <span
                      key={i}
                      className={cn("absolute left-0 -translate-y-1/2 truncate pr-3 text-[12px] transition-colors duration-150", lit ? "text-fg" : "text-fg-2")}
                      style={{ top: bandStart(i) + bandSize / 2, width: m.left }}
                    >
                      {c}
                    </span>
                  );
                })}

              {/* Direct labels: a value inside its segment when it fits, so most readings never need the tooltip. */}
              {segmentLabels &&
                !grouped &&
                live &&
                segs.map((row, i) =>
                  row.map((s) => {
                    const text = fmt(s.value);
                    const pad = series[s.si].pattern === "hatch" ? 10 : 4;
                    const fits = s.on && (vertical ? s.box.height >= 15 + pad / 2 && s.box.width >= text.length * 6.2 + pad : s.box.width >= text.length * 6.2 + pad + 4 && s.box.height >= 13);
                    if (!fits) return null;
                    const strong = series[s.si].pattern !== "hatch" && inkOf(s.si) >= 0.5;
                    return (
                      <motion.span
                        key={`${i}-${s.key}`}
                        // On a hatch the value sits on a small solid chip; over stripes bare digits don't read.
                        className={cn(
                          "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[10.5px] font-medium",
                          series[s.si].pattern === "hatch" ? "rounded-[2px] bg-fg px-[3px] leading-[14px] text-frame" : strong ? "text-frame" : "text-fg",
                        )}
                        initial={{ opacity: 0, left: s.box.x + s.box.width / 2, top: s.box.y + s.box.height / 2 }}
                        animate={{ opacity: grown ? dimOf(i, s.si) : 0, left: s.box.x + s.box.width / 2, top: s.box.y + s.box.height / 2 }}
                        transition={{ default: reduce ? { duration: 0 } : spring.soft, opacity: { duration: 0.15, delay: !settled && !reduce ? 0.25 : 0 } }}
                      >
                        {text}
                      </motion.span>
                    );
                  }),
                )}

              {endLabels &&
                live &&
                segs.map((row, i) => {
                  const fade = { opacity: { duration: 0.15, delay: !settled && !reduce ? 0.25 : 0 }, default: reduce ? { duration: 0 } : spring.soft };
                  const dim = activeI == null || activeI === i ? 1 : 0.4;
                  if (!grouped)
                    return (
                      <motion.span
                        key={i}
                        className={cn("absolute whitespace-nowrap text-[11px] font-medium text-fg-2", vertical ? "-translate-x-1/2 -translate-y-full pb-1" : "-translate-y-1/2 pl-2")}
                        initial={false}
                        animate={vertical ? { opacity: grown ? dim : 0, left: bandStart(i) + bandSize / 2, top: ends[i] } : { opacity: grown ? dim : 0, left: ends[i], top: bandStart(i) + bandSize / 2 }}
                        transition={fade}
                      >
                        {fmt(totals[i])}
                      </motion.span>
                    );
                  // Grouped rows print each bar's own value at its end.
                  return row.map((s) =>
                    s.on && s.box.height >= 10 ? (
                      <motion.span
                        key={`${i}-${s.key}`}
                        className="absolute -translate-y-1/2 whitespace-nowrap pl-1.5 text-[10.5px] text-fg-2"
                        initial={false}
                        animate={{ opacity: grown ? dimOf(i, s.si) : 0, left: Math.max(s.box.x + s.box.width, baseline), top: s.box.y + s.box.height / 2 }}
                        transition={fade}
                      >
                        {fmt(s.value)}
                      </motion.span>
                    ) : null,
                  );
                })}
            </div>

            {(empty || skeleton || allHidden) && (
              <div className="absolute grid place-items-center text-[12.5px] text-fg-3" style={{ left: m.left, top: m.top, width: plotW, height: plotH }}>
                {empty ? (
                  <span role="status">{emptyLabel}</span>
                ) : skeleton ? (
                  <span className="sr-only">Loading chart</span>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <span>All series are hidden</span>
                    <button
                      type="button"
                      onClick={() => setHidden([])}
                      className="h-7 rounded-md border border-line-2 bg-raised px-2.5 text-[12px] font-medium text-fg shadow-[var(--shadow)] outline-none transition-[background-color,border-color,scale] duration-150 hover:border-fg-4 hover:bg-hover focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 active:scale-[0.97]"
                    >
                      Show all
                    </button>
                  </div>
                )}
              </div>
            )}

            <AnimatePresence>
              {tipVisible && activeI != null && (
                <motion.div
                  key="tip"
                  id={tooltipId}
                  role="tooltip"
                  className="pointer-events-none absolute z-(--z-tooltip)"
                  style={{ left: tipLeft, top: tipTop, x: tipShift, y: vertical ? 0 : "-100%", transformOrigin: vertical ? undefined : "bottom center" }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.14, ease: ease.out }}
                >
                  <div className="min-w-[148px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    <div className="mb-1.5 whitespace-nowrap text-[11.5px] text-fg-2">{categories[activeI]}</div>
                    <div className="flex flex-col gap-1">
                      {/* Columns list the top of the stack first, the order the eye meets them. */}
                      {(vertical && !grouped ? [...segs[activeI]].reverse() : segs[activeI]).map((s) => {
                        if (!s.on) return null;
                        const sr = series[s.si];
                        const quiet = activeS != null && activeS !== s.si;
                        return (
                          <div key={s.key} className={cn("flex items-center gap-2 whitespace-nowrap text-[12px] transition-opacity duration-100", quiet && "opacity-45")}>
                            <svg width="8" height="8" aria-hidden className={cn("shrink-0", sr.className ?? "text-fg")}>
                              <rect width="8" height="8" rx="1.5" fill="currentColor" fillOpacity={sr.pattern === "hatch" ? inkOf(s.si) * 0.3 : inkOf(s.si)} />
                              {sr.pattern === "hatch" && <path d="M-1 4 4 -1M-1 8 8 -1M3 9 9 3" stroke="currentColor" strokeWidth="1.25" strokeOpacity={Math.max(0.55, inkOf(s.si))} />}
                            </svg>
                            <span className="min-w-0 flex-1 text-fg-2">{sr.label}</span>
                            {!grouped && visibleCount > 1 && totals[activeI] > 0 && <span className="pl-3 text-fg-3 tabular">{pct(Math.max(0, s.value) / totals[activeI])}</span>}
                            <span className={cn("text-right font-medium text-fg tabular", grouped || visibleCount < 2 ? "pl-3" : "min-w-8")}>{fmt(s.value)}</span>
                          </div>
                        );
                      })}
                      {!grouped && visibleCount > 1 && (
                        <div className="mt-0.5 flex items-center gap-2 border-t border-line pt-1.5 text-[12px]">
                          <span className="flex-1 text-fg-3">Total</span>
                          <span className="pl-3 font-medium text-fg tabular">{fmt(totals[activeI])}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      <span role="status" className="sr-only">
        {announce}
      </span>
      {/* The same numbers as a table, for screen readers and anything that reads the DOM instead of the picture. */}
      {n > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{categoryKey}</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
              {!grouped && <th scope="col">Total</th>}
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <th scope="row">{categories[i]}</th>
                {series.map((s) => (
                  <td key={s.key}>{fmt(num(d[s.key]))}</td>
                ))}
                {!grouped && <td>{fmt(series.reduce((sum, s) => sum + Math.max(0, num(d[s.key])), 0))}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
