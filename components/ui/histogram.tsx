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

const niceStep = (raw: number) => {
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
};
/** Round ticks inside [lo, hi]. */
function ticksIn(lo: number, hi: number, count: number) {
  if (!(hi > lo)) return { ticks: [lo], step: 1 };
  const step = niceStep((hi - lo) / Math.max(1, count));
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) ticks.push(Math.round(v / step) * step + 0);
  return { ticks, step };
}
/** How many decimals a step needs to print exactly, capped so a repeating fraction stays short. */
function decimals(step: number, cap = 3) {
  for (let d = 0; d < cap; d++) if (Math.abs(step * 10 ** d - Math.round(step * 10 ** d)) < 1e-6) return d;
  return cap;
}

export type HistogramBin = {
  /** Lower edge, inclusive. */
  x0: number;
  /** Upper edge, exclusive, except that a value exactly on the upper spec limit stays in the bin below it. */
  x1: number;
  count: number;
  /** Set when the whole bin lies beyond a spec limit. */
  out: "low" | "high" | null;
};

export type HistogramStats = {
  bins: HistogramBin[];
  binWidth: number;
  n: number;
  min: number;
  max: number;
  mean: number;
  /** Sample standard deviation (n − 1). */
  sigma: number;
  /** Readings below the lower limit and above the upper, counted from the raw values, not the bins. */
  below: number;
  above: number;
  /** Process capability: needs both limits for Cp, at least one for Cpk. */
  cp: number | null;
  cpk: number | null;
};

export type HistogramOptions = {
  /** A count, or the rule that picks one. Freedman–Diaconis resists outliers; Sturges suits small, near-normal samples. */
  bins?: number | "fd" | "sturges";
  lsl?: number;
  usl?: number;
};

/**
 * Bins raw readings. With spec limits the edges are anchored to them, so a limit is always a
 * bin boundary and no bar ever straddles "in spec" and "out of spec".
 */
export function computeHistogram(values: number[], { bins = "fd", lsl, usl }: HistogramOptions = {}): HistogramStats {
  const v = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  const n = v.length;
  if (!n) return { bins: [], binWidth: 0, n: 0, min: 0, max: 0, mean: 0, sigma: 0, below: 0, above: 0, cp: null, cpk: null };
  const min = v[0];
  const max = v[n - 1];
  const mean = v.reduce((s, x) => s + x, 0) / n;
  const sigma = n > 1 ? Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1)) : 0;
  const range = max - min;
  const q = (p: number) => {
    const at = (n - 1) * p;
    const i = Math.floor(at);
    return v[i] + (v[Math.min(n - 1, i + 1)] - v[i]) * (at - i);
  };

  let w: number;
  if (!range) w = Math.abs(min) > 0 ? niceStep(Math.abs(min) * 0.02) : 1;
  else if (typeof bins === "number") w = range / Math.max(1, Math.round(bins));
  else {
    const sturges = range / (Math.ceil(Math.log2(n)) + 1);
    const fd = 2 * (q(0.75) - q(0.25)) * n ** (-1 / 3);
    // A zero interquartile range (half the readings identical) would give FD a zero width.
    w = niceStep(bins === "fd" && fd > 0 ? fd : sturges);
    if (range / w > 60) w = niceStep(range / 60);
  }
  let anchor = typeof bins === "number" ? min : 0;
  if (lsl != null && usl != null && usl > lsl) {
    const span = usl - lsl;
    const k = Math.max(1, Math.round(span / w));
    if (Math.abs(span / w - k) > 1e-6 || typeof bins === "number") w = span / k;
    anchor = lsl;
  } else if (lsl != null || usl != null) anchor = (lsl ?? usl) as number;

  const eps = w * 1e-7;
  const first = anchor + Math.floor((min - anchor) / w + 1e-9) * w;
  const count = Math.max(1, Math.ceil((max - first) / w - 1e-9));
  const out: HistogramBin[] = Array.from({ length: count }, (_, i) => {
    const x0 = first + i * w;
    const x1 = first + (i + 1) * w;
    return { x0, x1, count: 0, out: lsl != null && x1 <= lsl + eps ? "low" : usl != null && x0 >= usl - eps ? "high" : null };
  });
  let below = 0;
  let above = 0;
  for (const x of v) {
    if (lsl != null && x < lsl) below++;
    if (usl != null && x > usl) above++;
    let i = Math.floor((x - first) / w + 1e-9);
    // A reading exactly on the upper limit is in spec, and the largest reading closes the last bin.
    if (i >= count || (usl != null && Math.abs(x - usl) <= eps && i > 0 && Math.abs(out[i]?.x0 - x) <= eps)) i--;
    out[Math.max(0, Math.min(count - 1, i))].count++;
  }
  const cp = sigma > 0 && lsl != null && usl != null ? (usl - lsl) / (6 * sigma) : null;
  const cpk = sigma > 0 && (lsl != null || usl != null) ? Math.min(usl != null ? (usl - mean) / (3 * sigma) : Infinity, lsl != null ? (mean - lsl) / (3 * sigma) : Infinity) : null;
  return { bins: out, binWidth: w, n, min, max, mean, sigma, below, above, cp, cpk };
}

export type HistogramProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Raw readings, in any order. Non-finite values are ignored. */
  data: number[];
  /** Names the chart for screen readers. */
  label: string;
  /** A bin count, or the rule that picks one. */
  bins?: number | "fd" | "sturges";
  /** Lower and upper spec limits. Bars wholly beyond one are marked. */
  lsl?: number;
  usl?: number;
  /** The nominal value. */
  target?: number;
  /** Printed after measurements: "N·m", "mm". */
  unit?: string;
  /** Plot height in pixels. */
  height?: number;
  /** Overlay the normal curve with the sample's mean and standard deviation. */
  fit?: boolean;
  /** The row of figures under the plot: count, mean, σ, Cpk, out of spec. */
  summary?: boolean;
  /** Formats measurements. Defaults to as many decimals as the bin width needs. */
  formatValue?: (value: number) => string;
  locale?: string;
  /** Loading: a skeleton with no data, or the last data dimmed while it refreshes. */
  loading?: boolean;
  emptyLabel?: string;
  /** Grow the bars from the baseline the first time the chart scrolls into view. */
  animated?: boolean;
};

export function Histogram({
  data,
  label,
  bins: binsProp = "fd",
  lsl,
  usl,
  target,
  unit,
  height = 200,
  fit = false,
  summary = true,
  formatValue,
  locale: localeProp,
  loading = false,
  emptyLabel = "No measurements yet",
  animated = true,
  className,
  ...rest
}: HistogramProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [index, setIndex] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const hatch = useId();
  const descId = useId();

  const stats = useMemo(() => computeHistogram(data, { bins: binsProp, lsl, usl }), [data, binsProp, lsl, usl]);
  const { bins, binWidth, n, mean, sigma } = stats;
  const k = bins.length;

  const places = decimals(binWidth || 1);
  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { minimumFractionDigits: places, maximumFractionDigits: places });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale, places]);
  const fine = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { minimumFractionDigits: places + 1, maximumFractionDigits: places + 1 });
    return (v: number) => nf.format(v);
  }, [locale, places]);
  const int = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const pct = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }), [locale]);
  const withUnit = (s: string) => (unit ? `${s} ${unit}` : s);

  // Geometry: scales, bar rectangles and the fitted curve, rebuilt only when the bins or the size change.
  const geo = useMemo(() => {
    const top = Math.max(1, ...bins.map((b) => b.count));
    const y = ticksIn(0, top, 4);
    const yTicks = y.ticks.filter((t) => Number.isInteger(t));
    const yMax = Math.max(top, Math.ceil(top / y.step) * y.step);
    if (yTicks[yTicks.length - 1] < yMax && Number.isInteger(yMax)) yTicks.push(yMax);
    const m = { top: lsl != null || usl != null || target != null ? 24 : 10, right: 12, bottom: 30, left: Math.max(...yTicks.map((t) => String(t).length)) * 6.4 + 12 };
    const plotW = Math.max(0, width - m.left - m.right);
    // The x range covers the bins and every reference line, with a bin of air beyond a limit so its line never sits on the frame.
    const lo = k ? Math.min(bins[0].x0, lsl != null ? lsl - binWidth : Infinity, target ?? Infinity) : 0;
    const hi = k ? Math.max(bins[k - 1].x1, usl != null ? usl + binWidth : -Infinity, target ?? -Infinity) : 1;
    const xAt = (v: number) => m.left + ((v - lo) / (hi - lo || 1)) * plotW;
    const yAt = (c: number) => m.top + height - (c / yMax) * height;
    const x = ticksIn(lo, hi, Math.max(2, Math.floor(plotW / 64)));
    const bars = bins.map((b) => {
      const x0 = xAt(b.x0);
      const x1 = xAt(b.x1);
      // A 1px gap between bars, unless they are too thin to spare it.
      const gap = x1 - x0 > 3 ? 1 : 0;
      return { x: x0 + gap / 2, width: Math.max(0.5, x1 - x0 - gap), y: yAt(b.count), height: Math.max(0, m.top + height - yAt(b.count)), mid: (x0 + x1) / 2 };
    });
    let curve = "";
    if (fit && sigma > 0 && n > 1) {
      for (let i = 0; i <= 64; i++) {
        const v = lo + ((hi - lo) * i) / 64;
        const density = (n * binWidth * Math.exp(-0.5 * ((v - mean) / sigma) ** 2)) / (sigma * Math.sqrt(2 * Math.PI));
        curve += `${i ? "L" : "M"}${xAt(v).toFixed(2)} ${Math.max(m.top, yAt(density)).toFixed(2)}`;
      }
    }
    return { m, plotW, xAt, yAt, yTicks, xTicks: x.ticks, xPlaces: decimals(x.step), bars, curve };
  }, [bins, k, binWidth, lsl, usl, target, width, height, fit, mean, sigma, n]);
  const { m, plotW, xAt, yAt, yTicks, xTicks, bars, curve } = geo;
  const totalH = height + m.top + m.bottom;
  const baseline = m.top + height;
  const tickFmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { minimumFractionDigits: geo.xPlaces, maximumFractionDigits: geo.xPlaces });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale, geo.xPlaces]);

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const live = k > 0;
  const grown = !animated || inView;
  const [settled, setSettled] = useState(!animated);
  useEffect(() => {
    if (!grown || settled) return;
    const t = window.setTimeout(() => setSettled(true), 420);
    return () => window.clearTimeout(t);
  }, [grown, settled]);

  // The tooltip rides one motion value: sprung after the pointer, jumped for the keyboard.
  const cx = useMotionValue(0);
  const side = useMotionValue(0);
  const tipX = useTransform([cx, side], ([x, s]: number[]) => `calc(${x}px + ${s < 0.5 ? 12 : -12}px - ${s * 100}%)`);
  const on = index != null && index < k && live && !skeleton ? index : null;
  const wasOn = useRef(false);
  const half = on != null ? bars[on].width / 2 : 0;
  const flip = on != null && bars[on].mid > m.left + plotW / 2 ? 1 : 0;
  // Anchored to the bar's outer edge, so the tooltip never covers the bar it describes.
  const targetX = on == null ? null : bars[on].mid + (flip ? -half : half);
  useEffect(() => {
    if (targetX == null) {
      wasOn.current = false;
      return;
    }
    side.jump(flip);
    if (!wasOn.current || reduce || keyboard) cx.jump(targetX);
    else animate(cx, targetX, spring.follow);
    wasOn.current = true;
  }, [targetX, flip, reduce, keyboard, cx, side]);

  const nearest = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.floor(((px - xAt(bins[0].x0)) / (xAt(bins[k - 1].x1) - xAt(bins[0].x0) || 1)) * k);
    return Math.min(k - 1, Math.max(0, i));
  };
  const range = (i: number) => withUnit(`${fmt(bins[i].x0)} – ${fmt(bins[i].x1)}`);
  const verdict = (i: number) => (bins[i].out === "low" ? "below LSL" : bins[i].out === "high" ? "above USL" : null);
  const readout = (i: number) => `${range(i)}: ${int.format(bins[i].count)} of ${int.format(n)}, ${pct.format(bins[i].count / n)}${verdict(i) ? `, ${verdict(i)}` : ""}`;
  const current = Math.min(index ?? Math.floor(k / 2), Math.max(0, k - 1));
  const outCount = stats.below + stats.above;
  const flow = reduce ? { duration: 0 } : spring.soft;

  // On a narrow plot the labels drop their numbers before they collide; the axis still carries them.
  const roomy = plotW >= 300;
  // Reference lines, left to right. Labels sit outside the spec window so they never meet in the middle.
  const refs = [
    lsl != null ? { key: "lsl", value: lsl, text: "LSL", limit: true, align: "end" as const } : null,
    target != null ? { key: "target", value: target, text: "Target", limit: false, align: "center" as const } : null,
    usl != null ? { key: "usl", value: usl, text: "USL", limit: true, align: "start" as const } : null,
  ]
    .filter((r) => r != null)
    .map((r) => {
      // A label that would run off the chart flips to the inside of its line.
      const need = (r.text.length + (roomy ? fmt(r.value).length + 1 : 0)) * 6.2 + 8;
      const x = xAt(r.value);
      return { ...r, align: r.align === "start" && x + need > width ? ("end" as const) : r.align === "end" && x - need < 0 ? ("start" as const) : r.align };
    });

  return (
    <div
      ref={root}
      data-slot="histogram"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 flex-col gap-3 text-fg", className)}
      {...rest}
    >
      <div
        ref={measure}
        role={live ? "slider" : "img"}
        aria-label={label}
        aria-describedby={descId}
        aria-valuemin={live ? 0 : undefined}
        aria-valuemax={live ? k - 1 : undefined}
        aria-valuenow={live ? current : undefined}
        aria-valuetext={live ? readout(current) : undefined}
        tabIndex={live ? 0 : undefined}
        className="relative w-full touch-pan-y select-none rounded-md outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-fg-3"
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
            // Start on the tallest bar: the mode is the first thing anyone asks of a distribution.
            setIndex(bins.reduce((best, b, i) => (b.count > bins[best].count ? i : best), 0));
          }
        }}
        onBlur={() => setIndex(null)}
        onKeyDown={(e) => {
          if (!live) return;
          const from = index ?? current;
          const to =
            e.key === "ArrowLeft" || e.key === "ArrowDown"
              ? Math.max(0, from - 1)
              : e.key === "ArrowRight" || e.key === "ArrowUp"
                ? Math.min(k - 1, from + 1)
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? k - 1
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
          {n
            ? `${int.format(n)} readings in ${k} bins. Mean ${withUnit(fine(mean))}, standard deviation ${fine(sigma)}.${lsl != null || usl != null ? ` ${int.format(outCount)} out of spec.` : ""} Use the arrow keys to read each bin.`
            : emptyLabel}
        </span>
        {width > 0 && (
          <>
            <svg width={width} height={totalH} aria-hidden className={cn("block overflow-visible transition-opacity duration-200", loading && n > 0 && "opacity-50")}>
              <defs>
                <pattern id={hatch} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)" className="text-danger">
                  <rect width="1.5" height="5" fill="currentColor" />
                </pattern>
              </defs>
              <AnimatePresence initial={false}>
                {yTicks.map((t) => {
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
                <g className="motion-safe:animate-pulse-soft">
                  {[0.12, 0.3, 0.55, 0.8, 0.95, 0.7, 0.42, 0.2, 0.08].map((h, i) => (
                    <rect key={i} x={m.left + (plotW / 9) * i + 1} y={baseline - h * height * 0.9} width={Math.max(0, plotW / 9 - 2)} height={h * height * 0.9} className="fill-fg/[0.06]" />
                  ))}
                </g>
              )}

              {/* The first grow is one scale on the whole group; after it each bar springs on its own when the data changes. */}
              <motion.g
                initial={false}
                animate={reduce ? { opacity: grown ? 1 : 0 } : { scaleY: grown ? 1 : 0 }}
                transition={reduce ? { duration: 0.15 } : { duration: 0.35, ease: ease.out }}
                style={{ originY: 1 }}
              >
                {bars.map((b, i) => {
                  const out = bins[i].out;
                  const dim = on != null && on !== i;
                  const box = { x: b.x, y: b.y, width: b.width, height: b.height };
                  return (
                    <g key={bins[i].x0.toFixed(6)} className="transition-opacity duration-150" style={{ opacity: dim ? 0.45 : 1 }}>
                      <motion.rect className={out ? "text-danger" : "text-fg"} fill="currentColor" fillOpacity={out ? 0.22 : 0.82} initial={false} animate={box} transition={flow} />
                      {/* Beyond a limit: the danger tone and a hatch, so the mark survives without color. */}
                      {out && <motion.rect fill={`url(#${hatch})`} initial={false} animate={box} transition={flow} />}
                    </g>
                  );
                })}
              </motion.g>

              {curve && (
                <motion.path
                  d={curve}
                  fill="none"
                  className="stroke-fg-2"
                  strokeWidth={1.25}
                  strokeLinejoin="round"
                  initial={false}
                  animate={{ pathLength: grown ? 1 : 0, opacity: grown ? 1 : 0 }}
                  transition={{ pathLength: { duration: reduce ? 0 : 0.4, ease: ease.out }, opacity: { duration: 0.1 } }}
                />
              )}

              {refs.map((r) => {
                const x = Math.round(xAt(r.value)) + 0.5;
                return (
                  <motion.line
                    key={r.key}
                    y1={m.top - 4}
                    y2={baseline}
                    className={r.limit ? "stroke-danger" : "stroke-fg-2"}
                    strokeWidth={1}
                    strokeDasharray={r.limit ? "3 3" : undefined}
                    initial={false}
                    animate={{ x1: x, x2: x }}
                    transition={flow}
                  />
                );
              })}

              {/* The mean, as a caret under the axis: it marks a place without adding a fourth line to the plot. */}
              {live && (
                <motion.path d="M-4 6.5 0 1.5 4 6.5Z" className="fill-fg" initial={false} animate={{ x: xAt(mean), y: baseline }} transition={flow} />
              )}

              {on != null && keyboard && (
                <rect x={bars[on].x - 2.5} y={m.top - 2} width={bars[on].width + 5} height={height + 4} rx={3} fill="none" className="stroke-fg-3" strokeWidth={1} />
              )}
            </svg>

            <div aria-hidden className="pointer-events-none absolute inset-0 text-2xs text-fg-3 tabular">
              <AnimatePresence initial={false}>
                {live &&
                  yTicks.map((t) => (
                    <motion.span
                      key={t}
                      className="absolute left-0 -translate-y-1/2 whitespace-nowrap pr-2 text-right"
                      style={{ width: m.left }}
                      initial={{ opacity: 0, top: yAt(t) }}
                      animate={{ opacity: 1, top: yAt(t) }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      transition={flow}
                    >
                      {int.format(t)}
                    </motion.span>
                  ))}
              </AnimatePresence>
              {live &&
                xTicks.map((t) => (
                  <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap text-[11px]" style={{ left: xAt(t), top: baseline + 11 }}>
                    {tickFmt(t)}
                  </span>
                ))}
              {live &&
                refs.map((r) => (
                  <motion.span
                    key={r.key}
                    className={cn(
                      "absolute top-0 flex gap-1 whitespace-nowrap text-[10.5px] leading-[14px]",
                      r.align === "end" ? "-translate-x-full pr-1.5" : r.align === "start" ? "pl-1.5" : "-translate-x-1/2",
                    )}
                    initial={false}
                    animate={{ left: xAt(r.value) }}
                    transition={flow}
                  >
                    <span className={cn("font-medium", r.limit ? "text-danger" : "text-fg-2")}>{r.text}</span>
                    {roomy && <span className="text-fg-3">{fmt(r.value)}</span>}
                  </motion.span>
                ))}
            </div>

            {empty && (
              <div role="status" className="absolute grid place-items-center text-[12.5px] text-fg-3" style={{ left: m.left, top: m.top, width: plotW, height }}>
                {emptyLabel}
              </div>
            )}

            <AnimatePresence>
              {on != null && (
                <motion.div
                  key="tip"
                  className="pointer-events-none absolute left-0 z-(--z-tooltip)"
                  style={{ top: m.top, x: tipX }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.14, ease: ease.out }}
                >
                  <div className="min-w-[140px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    <div className="mb-1.5 whitespace-nowrap text-[11.5px] text-fg-2 tabular">{range(on)}</div>
                    <div className="flex flex-col gap-1 text-[12px]">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="flex-1 text-fg-2">Readings</span>
                        <span className="pl-3 font-medium text-fg tabular">{int.format(bins[on].count)}</span>
                      </div>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="flex-1 text-fg-2">Share</span>
                        <span className="pl-3 font-medium text-fg tabular">{pct.format(bins[on].count / n)}</span>
                      </div>
                      {bins[on].out && (
                        <div className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap border-t border-line pt-1.5 font-medium text-danger">
                          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden>
                            <path d={bins[on].out === "high" ? "M4 .5 7.5 7H.5Z" : "M4 7.5 7.5 1H.5Z"} fill="currentColor" />
                          </svg>
                          {bins[on].out === "high" ? "Above USL" : "Below LSL"}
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

      {summary && !empty && (
        <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-3">
          {(skeleton
            ? [["n"], ["Mean"], ["Std dev"]]
            : [
                ["n", int.format(n)],
                ["Mean", withUnit(fine(mean))],
                ["Std dev", fine(sigma)],
                ...(stats.cpk != null ? [["Cpk", stats.cpk.toFixed(2)]] : []),
                ...(lsl != null || usl != null ? [["Out of spec", outCount ? `${int.format(outCount)} · ${pct.format(outCount / n)}` : "None", outCount ? "bad" : ""]] : []),
              ]
          ).map(([term, value, tone]) => (
            <div key={term} className="flex min-w-0 flex-col gap-0.5">
              <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-3">{term}</dt>
              {value == null ? (
                <dd className="h-[18px] w-12 rounded bg-fg/[0.07] motion-safe:animate-pulse-soft" />
              ) : (
                <dd className={cn("flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium tabular", tone ? "text-danger" : "text-fg")}>
                  {tone && (
                    <svg width="9" height="9" aria-hidden className="shrink-0">
                      <rect width="9" height="9" rx="1.5" fill="currentColor" fillOpacity="0.22" />
                      <path d="M-1 4 4 -1M-1 8.5 8.5 -1M3.5 10 10 3.5" stroke="currentColor" strokeWidth="1.25" />
                    </svg>
                  )}
                  {value}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}

      {/* The same distribution as a table, for screen readers and anything that reads the DOM instead of the picture. */}
      {k > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Range</th>
              <th scope="col">Readings</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {bins.map((b, i) => (
              <tr key={i}>
                <th scope="row">{range(i)}</th>
                <td>{int.format(b.count)}</td>
                <td>{verdict(i) ?? "In spec"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
