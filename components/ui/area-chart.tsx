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

/** Round ticks covering [min, max], always including zero: a filled area is read from its baseline. */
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
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v / step) * step);
  return out;
}

type Pt = { x: number; y: number };
const f = (n: number) => n.toFixed(2);

// One edge of a band. Monotone cubic (Fritsch–Carlson) never overshoots a peak, and run
// backwards over the same points it traces the same curve, which is how a band's floor
// meets the ceiling of the band below it exactly.
function edge(pts: Pt[], curve: "linear" | "monotone", start: "M" | "L") {
  const n = pts.length;
  let d = `${start}${f(pts[0].x)} ${f(pts[0].y)}`;
  if (curve === "linear" || n < 3) {
    for (let i = 1; i < n; i++) d += `L${f(pts[i].x)} ${f(pts[i].y)}`;
    return d;
  }
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    m.push((pts[i + 1].y - pts[i].y) / (dx[i] || 1));
  }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]));
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${f(pts[i].x + h)} ${f(pts[i].y + h * t[i])} ${f(pts[i + 1].x - h)} ${f(pts[i + 1].y - h * t[i + 1])} ${f(pts[i + 1].x)} ${f(pts[i + 1].y)}`;
  }
  return d;
}

const num = (v: unknown) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Series share one ink. The line steps down in opacity and changes its dash, so a series
// is never told apart by shade alone; the fill under it is a lighter step of the same ink.
const lineInk = [0.95, 0.62, 0.42, 0.3];
const fillInk = [0.4, 0.24, 0.14, 0.07];
const dashes = [undefined, "5 3", "1.5 3", "7 3 1.5 3"];

type Band = { key: string; si: number; on: boolean; line: string; area: string; values: (number | null)[]; tops: (number | null)[] };

/** All geometry for one render: scale, ticks and one line and one closed area per series. */
function layoutAreas<T extends Record<string, unknown>>(o: {
  data: T[];
  series: AreaSeries[];
  hidden: string[];
  stacked: boolean;
  normalized: boolean;
  curve: "linear" | "monotone";
  width: number;
  height: number;
  tickLabel: (v: number) => string;
}) {
  const { data, series, hidden, stacked, normalized, curve, width, height } = o;
  const n = data.length;
  const raw = series.map((s) => data.map((d) => num(d[s.key])));
  const on = series.map((s) => !hidden.includes(s.key));
  // A stack only makes sense for quantities that add up, so negatives count as zero in it.
  const totals = data.map((_, i) => raw.reduce((sum, r, si) => sum + (on[si] && r[i] != null ? Math.max(0, r[i] as number) : 0), 0));
  let lo = 0;
  let hi = 0;
  if (stacked) for (const t of totals) hi = Math.max(hi, t);
  else
    raw.forEach((r, si) => {
      if (on[si]) for (const v of r) if (v != null) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
    });
  const ticks = normalized ? [0, 0.25, 0.5, 0.75, 1] : niceTicks(lo, hi || 1, 4);
  const t0 = ticks[0];
  const t1 = ticks[ticks.length - 1];
  const m = { top: 10, right: 12, bottom: 26, left: Math.max(...ticks.map((t) => o.tickLabel(t).length)) * 6.4 + 10 };
  const plotW = Math.max(0, width - m.left - m.right);
  const xs = data.map((_, i) => m.left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW));
  const yAt = (v: number) => m.top + height - ((v - t0) / (t1 - t0 || 1)) * height;

  const acc = new Array<number>(n).fill(0);
  const bands: Band[] = series.map((s, si) => {
    const floor: Pt[] = [];
    const ceil: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const v = raw[si][i];
      let a = 0;
      let b = on[si] && v != null ? v : 0;
      if (stacked) {
        const k = normalized ? (totals[i] ? 1 / totals[i] : 0) : 1;
        a = acc[i] * k;
        acc[i] += Math.max(0, b);
        b = acc[i] * k;
      }
      floor.push({ x: xs[i], y: yAt(a) });
      ceil.push({ x: xs[i], y: yAt(b) });
    }
    // A missing value breaks the band into runs. A hidden series keeps its runs but
    // collapses onto its floor, so the path keeps its shape and can morph back out.
    let line = "";
    let area = "";
    for (let i = 0; i < n; ) {
      if (raw[si][i] == null) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < n && raw[si][j + 1] != null) j++;
      const top = ceil.slice(i, j + 1);
      const bottom = floor.slice(i, j + 1).reverse();
      // A lone point between two gaps still shows: a zero-length stroke with a round cap is a dot.
      line += top.length === 1 ? `M${f(top[0].x)} ${f(top[0].y)}L${f(top[0].x)} ${f(top[0].y)}` : edge(top, curve, "M");
      area += `${edge(top, curve, "M")}${edge(bottom, curve, "L")}Z`;
      i = j + 1;
    }
    return { key: s.key, si, on: on[si], line, area, values: raw[si], tops: raw[si].map((v, i) => (v == null || !on[si] ? null : ceil[i].y)) };
  });
  return { ticks, m, plotW, xs, yAt, bands, totals };
}

export type AreaSeries = {
  /** The field in each datum that holds this series' value. */
  key: string;
  label: string;
  /** Text-color class for this series, e.g. "text-danger". Defaults to the foreground at a stepped opacity. */
  className?: string;
};

export type AreaChartProps<T extends Record<string, unknown>> = Omit<React.ComponentProps<"div">, "children"> & {
  data: T[];
  /** The field on the x axis: a date label, a week, a timestamp string. */
  xKey: keyof T & string;
  /** Bottom of the stack first. */
  series: AreaSeries[];
  /** Names the chart for screen readers. */
  label: string;
  /** Plot height in pixels. */
  height?: number;
  /** Stack the series so the top edge is the total. Off overlays them from a shared baseline. */
  stacked?: boolean;
  /** Stack to 100% and read each series as its share. Implies stacked. */
  normalized?: boolean;
  curve?: "linear" | "monotone";
  formatValue?: (value: number) => string;
  formatX?: (x: string) => string;
  locale?: string;
  /** Series keys hidden by the legend (controlled). */
  hidden?: string[];
  defaultHidden?: string[];
  onHiddenChange?: (hidden: string[]) => void;
  /** A key above the plot. Defaults on when there is more than one series. */
  legend?: boolean;
  /** Loading: a placeholder with no data, or the last data dimmed while it refreshes. */
  loading?: boolean;
  emptyLabel?: string;
  /** Wipe the areas in from the left the first time the chart scrolls into view. */
  animated?: boolean;
};

export function AreaChart<T extends Record<string, unknown>>({
  data,
  xKey,
  series,
  label,
  height = 220,
  stacked: stackedProp = true,
  normalized = false,
  curve = "linear",
  formatValue,
  formatX,
  locale: localeProp,
  hidden: hiddenProp,
  defaultHidden = [],
  onHiddenChange,
  legend,
  loading = false,
  emptyLabel = "No data for this period",
  animated = true,
  className,
  ...rest
}: AreaChartProps<T>) {
  const stacked = stackedProp || normalized;
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [hidden, setHidden] = useControllableState({ value: hiddenProp, defaultValue: defaultHidden, onChange: onHiddenChange });
  const [index, setIndex] = useState<number | null>(null);
  const [emphasis, setEmphasis] = useState<string | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const clip = useId();
  const descId = useId();

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const pct = useMemo(() => {
    const pf = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
    return (v: number) => pf.format(v);
  }, [locale]);
  const tickLabel = normalized ? pct : fmt;

  // Every path string is built here once per change of data, size or visible series,
  // never while the pointer moves: a 500-point series scrubs without rebuilding anything.
  const { ticks, m, plotW, xs, yAt, bands, totals } = useMemo(
    () => layoutAreas({ data, series, hidden, stacked, normalized, curve, width, height, tickLabel }),
    [data, series, hidden, stacked, normalized, curve, width, height, tickLabel],
  );
  const n = data.length;
  const totalH = height + m.top + m.bottom;
  const visible = series.filter((s) => !hidden.includes(s.key));

  // X labels: as many as fit without touching, always including the last.
  const xLabel = (i: number) => (formatX ? formatX(String(data[i][xKey])) : String(data[i][xKey]));
  const xAxis = useMemo(() => {
    const text = data.map((d) => (formatX ? formatX(String(d[xKey])) : String(d[xKey])));
    const count = text.length;
    const longest = Math.max(4, ...text.map((t) => t.length));
    const fit = Math.max(2, Math.floor(plotW / (longest * 6.4 + 24)));
    const step = Math.max(1, Math.ceil((count - 1) / (fit - 1)));
    const at = count ? Array.from({ length: Math.floor((count - 1) / step) + 1 }, (_, k) => k * step) : [];
    if (at.length && at[at.length - 1] !== count - 1) {
      // Swap the last regular tick for the final point when they'd collide.
      if ((count - 1 - at[at.length - 1]) * (plotW / Math.max(1, count - 1)) < longest * 6.4 + 12) at.pop();
      at.push(count - 1);
    }
    return at;
  }, [data, xKey, formatX, plotW]);

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const allHidden = n > 0 && visible.length === 0;
  const live = n > 0 && !allHidden;
  const drawn = !animated || inView;
  // The wipe only happens once; after it the clip comes off so resizes are never clipped mid-flight.
  const [settled, setSettled] = useState(!animated);
  useEffect(() => {
    if (!drawn || settled) return;
    const t = window.setTimeout(() => setSettled(true), 450);
    return () => window.clearTimeout(t);
  }, [drawn, settled]);

  // The crosshair: one x, sprung after the pointer, jumped for the keyboard.
  const cx = useMotionValue(0);
  const side = useMotionValue(0);
  const tipX = useTransform([cx, side], ([x, s]: number[]) => `calc(${x}px + ${s < 0.5 ? 12 : -12}px - ${s * 100}%)`);
  const scrubbing = index != null && index < n && live && !skeleton;
  const wasOn = useRef(false);
  const targetX = index == null || index >= n ? null : xs[index];
  const flip = targetX != null && targetX > m.left + plotW / 2 ? 1 : 0;
  useEffect(() => {
    if (targetX == null) {
      wasOn.current = false;
      return;
    }
    // The tooltip sits right of the crosshair in the left half and left of it in the right half.
    side.jump(flip);
    if (!wasOn.current || reduce || keyboard) cx.jump(targetX);
    else animate(cx, targetX, spring.follow);
    wasOn.current = true;
  }, [targetX, flip, reduce, keyboard, cx, side]);

  const nearest = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - r.left - m.left) / (plotW || 1);
    return Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1))));
  };

  const toggle = (key: string) => {
    const hiding = !hidden.includes(key);
    setHidden(hiding ? [...hidden, key] : hidden.filter((k) => k !== key));
    // Showing a series again emphasizes it, so the eye finds where it came back; hiding lets go.
    setEmphasis(hiding ? null : key);
  };
  const tinted = (si: number) => !!series[si]?.className;
  const lineOf = (si: number) => (tinted(si) ? 1 : lineInk[Math.min(si, lineInk.length - 1)]);
  const fillOf = (si: number) => (stacked ? (tinted(si) ? 0.3 : fillInk[Math.min(si, fillInk.length - 1)]) : 0.1);
  const dashOf = (si: number) => dashes[si % dashes.length];
  const share = (i: number, v: number | null) => (v == null || !totals[i] ? null : Math.max(0, v) / totals[i]);
  const readout = (i: number) => {
    const parts = visible.map((s) => {
      const v = num(data[i][s.key]);
      const sh = share(i, v);
      return `${s.label} ${v == null ? "no data" : normalized && sh != null ? `${pct(sh)}, ${fmt(v)}` : fmt(v)}`;
    });
    if (stacked && visible.length > 1) parts.push(`total ${fmt(totals[i])}`);
    return `${xLabel(i)}: ${parts.join(", ")}`;
  };
  const current = Math.min(index ?? n - 1, Math.max(0, n - 1));
  // Everything that depends on the scale moves on one spring, so the grid never disagrees with the areas.
  const flow = reduce ? { duration: 0 } : spring.soft;

  return (
    <div
      ref={root}
      data-slot="area-chart"
      data-mode={normalized ? "normalized" : stacked ? "stacked" : "overlaid"}
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 flex-col gap-3 text-fg", className)}
      {...rest}
    >
      {(legend ?? series.length > 1) && (
        <div role="group" aria-label="Series" className="-ml-1.5 flex flex-wrap items-center gap-0.5">
          {series.map((s, si) => {
            const on = !hidden.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s.key)}
                onPointerEnter={(e) => e.pointerType === "mouse" && on && setEmphasis(s.key)}
                onPointerLeave={() => setEmphasis(null)}
                onFocus={() => on && setEmphasis(s.key)}
                onBlur={() => setEmphasis(null)}
                className={cn(
                  "group/key relative flex h-7 select-none items-center gap-1.5 rounded-md px-1.5 text-[12px] outline-none",
                  "transition-[background-color,color,scale] duration-150 hover:bg-hover active:scale-[0.97]",
                  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
                  "before:absolute before:-inset-x-0.5 before:-inset-y-2 before:content-[''] pointer-fine:before:hidden",
                  on ? "text-fg-2 hover:text-fg" : "text-fg-4 hover:text-fg-3",
                )}
              >
                {/* The key is the mark in miniature: the same fill step under the same dashed line. */}
                <svg width="14" height="10" aria-hidden className={cn("shrink-0 transition-opacity duration-200", s.className ?? "text-fg", !on && "opacity-30")}>
                  <rect x="0" y="2" width="14" height="8" rx="1" fill="currentColor" fillOpacity={fillOf(si)} />
                  <line x1="0.75" x2="13.25" y1="1.75" y2="1.75" stroke="currentColor" strokeOpacity={lineOf(si)} strokeWidth="1.5" strokeDasharray={dashOf(si)} />
                </svg>
                <span className={cn("transition-[text-decoration-color] duration-200", !on && "line-through decoration-fg-4")}>{s.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <div
        ref={measure}
        role={live ? "slider" : "img"}
        aria-label={label}
        aria-describedby={descId}
        aria-valuemin={live ? 0 : undefined}
        aria-valuemax={live ? n - 1 : undefined}
        aria-valuenow={live ? current : undefined}
        aria-valuetext={live ? readout(current) : undefined}
        tabIndex={live ? 0 : undefined}
        className="relative w-full cursor-crosshair touch-pan-y select-none rounded-md outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-fg-3"
        style={{ height: totalH }}
        onPointerMove={(e) => {
          if (!live || (e.pointerType !== "mouse" && e.buttons === 0)) return;
          setKeyboard(false);
          setIndex(nearest(e));
        }}
        onPointerDown={(e) => {
          if (!live) return;
          setKeyboard(false);
          setIndex(nearest(e));
        }}
        onPointerUp={(e) => e.pointerType !== "mouse" && setIndex(null)}
        onPointerLeave={() => setIndex(null)}
        onPointerCancel={() => setIndex(null)}
        onFocus={(e) => {
          if (live && e.currentTarget.matches(":focus-visible")) {
            setKeyboard(true);
            setIndex(n - 1);
          }
        }}
        onBlur={() => setIndex(null)}
        onKeyDown={(e) => {
          if (!live) return;
          const from = index ?? n - 1;
          const to =
            e.key === "ArrowLeft" || e.key === "ArrowDown"
              ? Math.max(0, from - 1)
              : e.key === "ArrowRight" || e.key === "ArrowUp"
                ? Math.min(n - 1, from + 1)
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? n - 1
                    : e.key === "PageDown"
                      ? Math.max(0, from - 7)
                      : e.key === "PageUp"
                        ? Math.min(n - 1, from + 7)
                        : undefined;
          if (e.key === "Escape" && index != null) {
            e.preventDefault();
            setIndex(null);
            return;
          }
          if (to == null) return;
          e.preventDefault();
          setKeyboard(true);
          setIndex(to);
        }}
      >
        <span id={descId} className="sr-only">
          {n ? `${n} points from ${xLabel(0)} to ${xLabel(n - 1)}. Use the arrow keys to read each point.` : emptyLabel}
        </span>
        {width > 0 && (
          <>
            <svg width={width} height={totalH} aria-hidden className={cn("block overflow-visible transition-opacity duration-200", loading && n > 0 && "opacity-50")}>
              <defs>
                <clipPath id={clip}>
                  <motion.rect
                    x={m.left - 3}
                    y={0}
                    height={totalH}
                    initial={false}
                    animate={{ width: drawn ? plotW + 6 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.4, ease: ease.out }}
                  />
                </clipPath>
              </defs>
              <AnimatePresence initial={false}>
                {ticks.map((t) => {
                  const y = Math.round(yAt(t)) + 0.5;
                  return (
                    <motion.line
                      key={t}
                      x1={m.left}
                      x2={width - m.right}
                      className={t === 0 ? "stroke-line-2" : "stroke-line"}
                      strokeWidth={1}
                      initial={{ opacity: 0, y1: y, y2: y }}
                      animate={{ opacity: 1, y1: y, y2: y }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      transition={flow}
                    />
                  );
                })}
              </AnimatePresence>

              {skeleton && (
                <path
                  d={`${edge(Array.from({ length: 8 }, (_, i) => ({ x: m.left + (i / 7) * plotW, y: m.top + height * (0.45 + 0.2 * Math.sin(i * 1.1)) })), "monotone", "M")}L${f(m.left + plotW)} ${m.top + height}L${f(m.left)} ${m.top + height}Z`}
                  className="fill-fg/[0.06] motion-safe:animate-pulse-soft"
                />
              )}

              <g clipPath={settled ? undefined : `url(#${clip})`} opacity={reduce && !drawn ? 0 : 1} style={{ pointerEvents: "none" }}>
                {bands.map((b) => {
                  const dim = emphasis != null && emphasis !== b.key && !hidden.includes(emphasis);
                  return (
                    <motion.path
                      key={b.key}
                      className={series[b.si].className ?? "text-fg"}
                      fill="currentColor"
                      initial={false}
                      animate={{ d: b.area, fillOpacity: !b.on ? 0 : dim ? fillOf(b.si) * 0.35 : fillOf(b.si) }}
                      transition={{ d: flow, fillOpacity: { duration: 0.15 } }}
                    />
                  );
                })}
                {/* Lines go on top of every fill so each band keeps a crisp upper edge. */}
                {bands.map((b) => {
                  const dim = emphasis != null && emphasis !== b.key && !hidden.includes(emphasis);
                  return (
                    <motion.path
                      key={b.key}
                      className={series[b.si].className ?? "text-fg"}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={dashOf(b.si)}
                      initial={false}
                      animate={{ d: b.line, strokeOpacity: !b.on ? 0 : dim ? lineOf(b.si) * 0.3 : lineOf(b.si) }}
                      transition={{ d: flow, strokeOpacity: { duration: 0.15 } }}
                    />
                  );
                })}
              </g>

              {/* Crosshair and a ringed dot on each visible series' top edge. */}
              <motion.g initial={false} animate={{ opacity: scrubbing ? 1 : 0 }} transition={{ duration: scrubbing ? 0.1 : 0.12 }}>
                <motion.line y1={m.top} y2={m.top + height} x1={cx} x2={cx} className="stroke-fg/30" strokeWidth={1} />
                {scrubbing &&
                  index != null &&
                  bands.map((b) => {
                    const y = b.tops[index];
                    if (y == null) return null;
                    return (
                      <motion.circle
                        key={b.key}
                        r={3.5}
                        cx={cx}
                        initial={false}
                        animate={{ cy: y }}
                        transition={reduce || keyboard ? { duration: 0 } : spring.follow}
                        className={cn(series[b.si].className ?? "text-fg", "stroke-raised")}
                        fill="currentColor"
                        strokeWidth={1.5}
                      />
                    );
                  })}
              </motion.g>
            </svg>

            <div aria-hidden className="pointer-events-none absolute inset-0 text-2xs text-fg-3 tabular">
              <AnimatePresence initial={false}>
                {live &&
                  ticks.map((t) => (
                    <motion.span
                      key={t}
                      className="absolute left-0 -translate-y-1/2 whitespace-nowrap pr-2 text-right"
                      style={{ width: m.left }}
                      initial={{ opacity: 0, top: yAt(t) }}
                      animate={{ opacity: 1, top: yAt(t) }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      transition={flow}
                    >
                      {tickLabel(t)}
                    </motion.span>
                  ))}
              </AnimatePresence>
              {xAxis.map((i) => (
                <span
                  key={i}
                  className={cn(
                    "absolute whitespace-nowrap text-[11px] transition-colors duration-150",
                    i === 0 && n > 1 ? "" : i === n - 1 && n > 1 ? "-translate-x-full" : "-translate-x-1/2",
                    index === i ? "text-fg" : "text-fg-3",
                  )}
                  style={{ left: xs[i], top: m.top + height + 8 }}
                >
                  {xLabel(i)}
                </span>
              ))}
            </div>

            {(empty || allHidden) && (
              <div className="absolute grid place-items-center" style={{ left: m.left, top: m.top, width: plotW, height }}>
                {empty ? (
                  <span role="status" className="text-[12.5px] text-fg-3">
                    {emptyLabel}
                  </span>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-[12.5px] text-fg-3">All series are hidden</span>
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
              {scrubbing && index != null && (
                <motion.div
                  key="tip"
                  className="pointer-events-none absolute left-0 z-(--z-tooltip)"
                  style={{ top: m.top, x: tipX }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.14, ease: ease.out }}
                >
                  <div className="min-w-[148px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    <div className="mb-1.5 whitespace-nowrap text-[11.5px] text-fg-2">{xLabel(index)}</div>
                    <div className="flex flex-col gap-1">
                      {/* Listed top of the stack first, the order the eye meets them on the plot. */}
                      {series
                        .map((s, si) => ({ s, si }))
                        .reverse()
                        .map(({ s, si }) => {
                          if (hidden.includes(s.key)) return null;
                          const v = num(data[index][s.key]);
                          const sh = share(index, v);
                          return (
                            <div key={s.key} className="flex items-center gap-2 whitespace-nowrap text-[12px]">
                              <svg width="10" height="8" aria-hidden className={cn("shrink-0", s.className ?? "text-fg")}>
                                <rect x="0" y="2" width="10" height="6" rx="1" fill="currentColor" fillOpacity={fillOf(si)} />
                                <line x1="0.5" x2="9.5" y1="1.5" y2="1.5" stroke="currentColor" strokeOpacity={lineOf(si)} strokeWidth="1.5" strokeDasharray={dashOf(si) ? "2.5 2" : undefined} />
                              </svg>
                              <span className="min-w-0 flex-1 text-fg-2">{s.label}</span>
                              {normalized && v != null && <span className="pl-3 text-fg-3 tabular">{fmt(v)}</span>}
                              <span className={cn("font-medium text-fg tabular", normalized ? "w-9 text-right" : "pl-3")}>
                                {v == null ? "–" : normalized ? (sh == null ? "–" : pct(sh)) : fmt(v)}
                              </span>
                            </div>
                          );
                        })}
                      {stacked && visible.length > 1 && (
                        <div className="mt-0.5 flex items-center gap-2 border-t border-line pt-1.5 text-[12px]">
                          <span className="flex-1 text-fg-3">Total</span>
                          <span className="pl-3 font-medium text-fg tabular">{fmt(totals[index])}</span>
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

      {/* The same numbers as a table, for screen readers and anything that reads the DOM instead of the picture. */}
      {n > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{xKey}</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <th scope="row">{xLabel(i)}</th>
                {series.map((s) => {
                  const v = num(d[s.key]);
                  return <td key={s.key}>{v == null ? "No data" : fmt(v)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
