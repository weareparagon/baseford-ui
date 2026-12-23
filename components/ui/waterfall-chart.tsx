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

/** Round tick values that cover [min, max], always including zero. */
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

// A column from `base` to `end`, rounded only at the data end. The command
// structure never changes, so Motion can morph one bar into another.
function barPath(x0: number, x1: number, base: number, end: number, radius: number) {
  const r = Math.max(0, Math.min(radius, Math.abs(end - base), (x1 - x0) / 2));
  const dir = end < base ? -1 : 1;
  const er = end - dir * r;
  const f = (n: number) => n.toFixed(2);
  return `M${f(x0)} ${f(base)}L${f(x0)} ${f(er)}Q${f(x0)} ${f(end)} ${f(x0 + r)} ${f(end)}L${f(x1 - r)} ${f(end)}Q${f(x1)} ${f(end)} ${f(x1)} ${f(er)}L${f(x1)} ${f(base)}Z`;
}

export type WaterfallStep = {
  label: string;
  /** A delta adds this to the running total. A total with a value restarts the running total there; without one it reports it. */
  value?: number;
  /** delta floats from the running total. total and subtotal stand on the baseline. */
  kind?: "delta" | "total" | "subtotal";
};

export type WaterfallBar = {
  label: string;
  kind: "delta" | "total" | "subtotal";
  index: number;
  /** Where the bar starts and ends on the value axis. Totals start at zero. */
  start: number;
  end: number;
  /** The signed change. Zero for totals. */
  delta: number;
  /** The running total after this step. */
  total: number;
};

/** Walks the steps and returns each bar's extent and the running total after it. */
export function computeWaterfall(data: WaterfallStep[]): WaterfallBar[] {
  let running = 0;
  return data.map((d, index) => {
    const kind = d.kind ?? "delta";
    if (kind === "delta") {
      const delta = Number.isFinite(d.value) ? (d.value as number) : 0;
      const start = running;
      running += delta;
      return { label: d.label, kind, index, start, end: running, delta, total: running };
    }
    if (d.value != null && Number.isFinite(d.value)) running = d.value;
    return { label: d.label, kind, index, start: 0, end: running, delta: 0, total: running };
  });
}

function Arrow({ up }: { up: boolean }) {
  return (
    <svg width="7" height="7" viewBox="0 0 8 8" aria-hidden className="shrink-0">
      <path d={up ? "M4 1 7.5 7H.5Z" : "M4 7 .5 1h7Z"} fill="currentColor" />
    </svg>
  );
}

export type WaterfallChartProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The steps in order. Usually a total, some deltas, and a closing total. */
  data: WaterfallStep[];
  /** Names the chart for screen readers. */
  label: string;
  /** Plot height in pixels. */
  height?: number;
  /**
   * What an increase means. neutral keeps both directions in the foreground;
   * good colors increases success and decreases danger; bad is the reverse
   * (cost, scrap, losses). Direction is always also an arrow, a sign and a hatch.
   */
  increase?: "neutral" | "good" | "bad";
  formatValue?: (value: number) => string;
  locale?: string;
  /** Print each step's value at its bar. Defaults on; hides itself when the columns are too narrow. */
  valueLabels?: boolean;
  /** Loading: a skeleton with no data, or the last data dimmed while it refreshes. */
  loading?: boolean;
  /** Shown in the plot when data is empty. */
  emptyLabel?: string;
  /** Grow the bars in step order the first time the chart scrolls into view. */
  animated?: boolean;
  /** A key above the plot. */
  legend?: boolean;
};

export function WaterfallChart({
  data,
  label,
  height = 220,
  increase = "neutral",
  formatValue,
  locale: localeProp,
  valueLabels = true,
  loading = false,
  emptyLabel = "No data for this period",
  animated = true,
  legend = true,
  className,
  ...rest
}: WaterfallChartProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const [rover, setRover] = useState(0);
  const tooltipId = useId();
  const hatch = useId();

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const signed = (v: number) => `${v < 0 ? "−" : "+"}${fmt(Math.abs(v))}`;

  const steps = useMemo(() => computeWaterfall(data), [data]);
  const n = steps.length;

  // Everything measured in pixels, recomputed only when the data or the width changes.
  const g = useMemo(() => {
    const extents = steps.flatMap((s) => [s.start, s.end]);
    const ticks = niceTicks(Math.min(0, ...extents), Math.max(0, ...extents), 4);
    const t0 = ticks[0];
    const t1 = ticks[ticks.length - 1];
    const tickWidth = Math.max(...ticks.map((t) => fmt(t).length)) * 6.4 + 10;
    const plotW = Math.max(0, width - tickWidth - 4);
    const band = plotW / Math.max(1, n || 6);
    // Names wrap onto a second line first; when even one word is wider than its column, they tilt.
    const wrap = steps.some((s) => s.label.length * 6.2 + 8 > band);
    const tilt = steps.some((s) => Math.max(...s.label.split(" ").map((w) => w.length)) * 6.2 + 4 > band);
    const longest = Math.max(0, ...steps.map((s) => s.label.length));
    const m = { top: 22, right: 4, bottom: tilt ? Math.min(72, longest * 3.9 + 18) : wrap ? 40 : 26, left: tickWidth };
    const y = (v: number) => m.top + height - ((v - t0) / (t1 - t0 || 1)) * height;
    const thick = Math.max(4, Math.min(40, band * 0.64));
    const labelNeed = Math.max(0, ...steps.map((s) => (s.kind === "delta" ? fmt(Math.abs(s.delta)).length + 2.6 : fmt(s.total).length))) * 6.3 + 6;
    const bars = steps.map((s, i) => {
      const x0 = m.left + i * band + (band - thick) / 2;
      const y0 = y(s.start);
      const y1 = y(s.end);
      // A zero step still gets a visible sliver so it can be found.
      const end = Math.abs(y1 - y0) < 1.5 && s.kind === "delta" ? y0 - 1.5 : y1;
      const top = Math.min(y0, end);
      const bottom = Math.max(y0, end);
      const down = s.kind === "delta" && s.delta < 0;
      // Decreases label below the bar, unless that would run into the axis labels.
      const below = down && bottom + 18 <= m.top + height;
      return { ...s, down, x0, x1: x0 + thick, top, bottom, below, d: barPath(x0, x0 + thick, y0, end, 3), d0: barPath(x0, x0 + thick, y0, y0, 3) };
    });
    return { ticks, m, plotW, band, y, thick, bars, wrap, tilt, fits: labelNeed <= band, totalH: height + m.top + m.bottom };
  }, [steps, n, width, height, fmt]);
  const { ticks, m, plotW, band, bars, totalH } = g;

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const grown = !animated || inView;
  // The first grow runs in step order; every later change morphs in place.
  const [settled, setSettled] = useState(!animated);
  useEffect(() => {
    if (!grown || settled) return;
    const t = window.setTimeout(() => setSettled(true), 500);
    return () => window.clearTimeout(t);
  }, [grown, settled]);
  const active = hover ?? focus;
  const showValues = valueLabels && g.fits;

  const indexAt = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - m.left) / band);
    return i >= 0 && i < n ? i : null;
  };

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

  // Tooltip anchor: beside the column, on the side with more room, so it never covers the bar.
  const tx = useMotionValue(0);
  const ts = useMotionValue(0);
  const tipLeft = useTransform(tx, (v) => `${v}px`);
  const tipShift = useTransform(ts, (v) => `${-v * 100}%`);
  const tipVisible = active != null && !skeleton && !empty && active < n;
  const on = tipVisible && active != null ? bars[active] : null;
  const right = on ? (on.x0 + on.x1) / 2 < width / 2 : true;
  const ax = on ? (right ? on.x1 + 10 : on.x0 - 10) : null;
  const wasVisible = useRef(false);
  const keyboard = focus != null && hover == null;
  useEffect(() => {
    if (ax == null) {
      wasVisible.current = false;
      return;
    }
    // The first appearance lands in place; after that it glides between bars. Keys jump.
    if (!wasVisible.current || reduce || keyboard) {
      tx.jump(ax);
      ts.jump(right ? 0 : 1);
    } else {
      animate(tx, ax, spring.follow);
      animate(ts, right ? 0 : 1, spring.follow);
    }
    wasVisible.current = true;
  }, [ax, right, reduce, keyboard, tx, ts]);

  const tone = (down: boolean) => (increase === "neutral" ? "text-fg" : (increase === "good") === down ? "text-danger" : "text-success");
  const kindWord = (b: WaterfallBar) => (b.kind === "total" ? "total" : b.kind === "subtotal" ? "subtotal" : b.delta < 0 ? "decrease" : "increase");
  const describe = (b: WaterfallBar) =>
    b.kind === "delta" ? `${b.label}: ${kindWord(b)} of ${fmt(Math.abs(b.delta))}, running total ${fmt(b.total)}` : `${b.label}: ${kindWord(b)} ${fmt(b.total)}`;

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let to: number | undefined;
    if (next) to = Math.min(n - 1, Math.max(0, i + next));
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    else if (e.key === "Escape") return setFocus(null);
    if (to == null) return;
    e.preventDefault();
    e.currentTarget.parentElement?.querySelector<SVGElement>(`[data-index="${to}"]`)?.focus();
  };
  const tabbable = Math.min(rover, Math.max(0, n - 1));
  const hasDown = bars.some((b) => b.down);
  const hasUp = bars.some((b) => b.kind === "delta" && !b.down);
  const stepDelay = (i: number) => (reduce || settled ? 0 : Math.min(i * 0.03, 0.16));

  return (
    <div
      ref={root}
      data-slot="waterfall-chart"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 select-none flex-col gap-3 text-fg", className)}
      {...rest}
    >
      {legend && n > 0 && (
        <ul aria-label="Legend" className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11.5px] text-fg-2">
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-fg opacity-90" />
            Total
          </li>
          {hasUp && (
            <li className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-[2px] bg-current", tone(false))} style={{ opacity: increase === "neutral" ? 0.5 : 0.9 }} />
              <span className="flex items-center gap-1">
                Increase <Arrow up />
              </span>
            </li>
          )}
          {hasDown && (
            <li className="flex items-center gap-1.5">
              <span
                className={cn("size-2 rounded-[2px] border border-current bg-[repeating-linear-gradient(-45deg,currentColor_0_1px,transparent_1px_3px)]", tone(true))}
                style={{ opacity: increase === "neutral" ? 0.7 : 1 }}
              />
              <span className="flex items-center gap-1">
                Decrease <Arrow up={false} />
              </span>
            </li>
          )}
        </ul>
      )}

      <div ref={measure} className="relative w-full" style={{ height: totalH }}>
        {width > 0 && (
          <>
            <svg
              width={width}
              height={totalH}
              role="group"
              aria-label={label}
              aria-roledescription="waterfall chart"
              className={cn("block overflow-visible transition-opacity duration-200", loading && n > 0 && "opacity-50")}
              onPointerMove={(e) => {
                if (skeleton || empty) return;
                if (e.pointerType === "mouse" || !pinned) setHover(indexAt(e));
              }}
              onPointerDown={(e) => {
                if (e.pointerType === "mouse" || skeleton || empty) return;
                setHover(indexAt(e));
                setPinned(true);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") setHover(null);
              }}
            >
              <defs>
                {/* Decreases are hatched, so direction survives without color. */}
                <pattern id={hatch} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)" className={tone(true)}>
                  <rect width="4" height="1.5" fill="currentColor" />
                </pattern>
              </defs>

              <g aria-hidden>
                <AnimatePresence initial={false}>
                  {ticks.map((t) => {
                    const p = Math.round(g.y(t)) + 0.5;
                    return (
                      <motion.line
                        key={t}
                        x1={m.left}
                        x2={width - m.right}
                        className={t === 0 ? "stroke-line-2" : "stroke-line"}
                        strokeWidth={1}
                        initial={{ opacity: 0, y1: p, y2: p }}
                        animate={{ opacity: 1, y1: p, y2: p }}
                        exit={{ opacity: 0, transition: { duration: 0.12 } }}
                        transition={{ duration: reduce ? 0 : 0.3, ease: ease.inOut }}
                      />
                    );
                  })}
                </AnimatePresence>
              </g>

              {skeleton && (
                <g aria-hidden className="motion-safe:animate-pulse-soft">
                  {[
                    [0, 0.82],
                    [0.6, 0.82],
                    [0.44, 0.6],
                    [0.3, 0.44],
                    [0.3, 0.38],
                    [0, 0.38],
                  ].map(([a, b], i) => {
                    const x0 = m.left + i * band + (band - g.thick) / 2;
                    return <path key={i} d={barPath(x0, x0 + g.thick, m.top + height * (1 - a), m.top + height * (1 - b), 3)} className="fill-fg/[0.06]" />;
                  })}
                </g>
              )}

              {/* Hairlines carry each bar's end level across to the next bar. */}
              <g aria-hidden>
                {bars.slice(0, -1).map((b, i) => {
                  const p = Math.round(g.y(b.end)) + 0.5;
                  return (
                    <motion.line
                      key={i}
                      className="stroke-fg/30"
                      strokeWidth={1}
                      initial={false}
                      animate={{ x1: b.x1, x2: bars[i + 1].x0, y1: p, y2: p, opacity: grown ? 1 : 0 }}
                      transition={{ duration: reduce ? 0 : settled ? 0.3 : 0.2, ease: ease.inOut, delay: reduce || settled ? 0 : stepDelay(i) + 0.14 }}
                    />
                  );
                })}
              </g>

              {bars.map((b, i) => {
                const dim = active != null && active !== i;
                return (
                  <g
                    key={`${i}-${b.label}`}
                    data-index={i}
                    data-kind={b.kind}
                    tabIndex={i === tabbable ? 0 : -1}
                    role="img"
                    aria-label={describe(b)}
                    aria-describedby={active === i ? tooltipId : undefined}
                    className="outline-none transition-opacity duration-150"
                    style={{ opacity: dim ? 0.4 : 1 }}
                    onFocus={(e) => {
                      setRover(i);
                      if ((e.currentTarget as Element).matches(":focus-visible")) setFocus(i);
                    }}
                    onBlur={() => setFocus(null)}
                    onKeyDown={(e) => onKey(e, i)}
                  >
                    {/* The hit area is the whole band, not just the painted bar. */}
                    <rect x={m.left + i * band} y={m.top} width={band} height={height} fill="transparent" />
                    {focus === i && (
                      <rect aria-hidden x={m.left + i * band + 2} y={m.top - 4} width={Math.max(0, band - 4)} height={height + 8} rx={6} fill="none" className="stroke-fg-3" strokeWidth={1} />
                    )}
                    <motion.path
                      className={b.kind === "delta" ? tone(b.down) : "text-fg"}
                      fill={b.down ? `url(#${hatch})` : "currentColor"}
                      fillOpacity={b.kind !== "delta" ? 0.9 : b.down ? (increase === "neutral" ? 0.75 : 1) : increase === "neutral" ? 0.5 : 0.9}
                      stroke={b.down ? "currentColor" : "none"}
                      strokeOpacity={increase === "neutral" ? 0.55 : 0.9}
                      strokeWidth={1}
                      initial={false}
                      animate={{ d: grown ? b.d : b.d0 }}
                      transition={reduce ? { duration: 0 } : settled ? { duration: 0.3, ease: ease.inOut } : { duration: 0.24, ease: ease.out, delay: stepDelay(i) }}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Text is HTML so it inherits the type, wraps, and never scales with the SVG. */}
            <div aria-hidden className="pointer-events-none absolute inset-0 text-2xs text-fg-3 tabular">
              <AnimatePresence initial={false}>
                {n > 0 &&
                  ticks.map((t) => (
                    <motion.span
                      key={t}
                      className="absolute left-0 -translate-y-1/2 whitespace-nowrap pr-2 text-right"
                      style={{ width: m.left }}
                      initial={{ opacity: 0, top: g.y(t) }}
                      animate={{ opacity: 1, top: g.y(t) }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      transition={{ duration: reduce ? 0 : 0.3, ease: ease.inOut }}
                    >
                      {fmt(t)}
                    </motion.span>
                  ))}
              </AnimatePresence>
              {bars.map((b, i) => (
                <span
                  key={i}
                  className={cn(
                    "absolute text-[11px] leading-[13px] transition-colors duration-150",
                    g.tilt ? "origin-top-right -translate-x-full -rotate-[40deg] whitespace-nowrap text-right" : "-translate-x-1/2 overflow-hidden text-center",
                    !g.tilt && (g.wrap ? "line-clamp-2" : "truncate"),
                    active === i ? "text-fg" : b.kind === "delta" ? "text-fg-3" : "text-fg-2",
                  )}
                  style={{ left: m.left + i * band + band / 2 + (g.tilt ? 4 : 0), top: m.top + height + 8, width: g.tilt ? undefined : Math.max(0, band - 4) }}
                >
                  {b.label}
                </span>
              ))}
              {showValues &&
                bars.map((b, i) => (
                  <motion.span
                    key={i}
                    className={cn(
                      "absolute flex -translate-x-1/2 items-center gap-[3px] whitespace-nowrap text-[11px] leading-none",
                      b.below ? "pt-1.5" : "-translate-y-full pb-1.5",
                      b.kind !== "delta" ? "font-medium text-fg" : increase === "neutral" ? "text-fg-2" : tone(b.down),
                    )}
                    initial={false}
                    animate={{ left: (b.x0 + b.x1) / 2, top: b.below ? b.bottom : b.top, opacity: grown ? (active == null || active === i ? 1 : 0.4) : 0 }}
                    transition={{
                      left: { duration: 0 },
                      top: { duration: reduce || !settled ? 0 : 0.3, ease: ease.inOut },
                      opacity: { duration: 0.15, delay: reduce || settled ? 0 : stepDelay(i) + 0.16 },
                    }}
                  >
                    {b.kind === "delta" && <Arrow up={!b.down} />}
                    {b.kind === "delta" ? signed(b.delta) : fmt(b.total)}
                  </motion.span>
                ))}
            </div>

            {(empty || skeleton) && (
              <div className="absolute grid place-items-center text-[12.5px] text-fg-3" style={{ left: m.left, top: m.top, width: plotW, height }} role={empty ? "status" : undefined}>
                {empty ? emptyLabel : <span className="sr-only">Loading chart</span>}
              </div>
            )}

            <AnimatePresence>
              {on && (
                <motion.div
                  key="tip"
                  id={tooltipId}
                  role="tooltip"
                  className="pointer-events-none absolute z-(--z-tooltip)"
                  style={{ left: tipLeft, top: m.top, x: tipShift }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.14, ease: ease.out }}
                >
                  <div className="min-w-[148px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    <div className="mb-1.5 whitespace-nowrap text-[11.5px] text-fg-2">{on.label}</div>
                    <div className="flex flex-col gap-1">
                      {on.kind === "delta" && (
                        <div className="flex items-center gap-2 whitespace-nowrap text-[12px]">
                          <span className={cn("flex size-2 shrink-0 items-center justify-center", increase === "neutral" ? "text-fg-2" : tone(on.down))}>
                            <Arrow up={!on.down} />
                          </span>
                          <span className="flex-1 text-fg-2">{on.down ? "Decrease" : "Increase"}</span>
                          <span className={cn("pl-3 font-medium tabular", increase === "neutral" ? "text-fg" : tone(on.down))}>{signed(on.delta)}</span>
                        </div>
                      )}
                      <div className={cn("flex items-center gap-2 whitespace-nowrap text-[12px]", on.kind === "delta" && "mt-0.5 border-t border-line pt-1.5")}>
                        {on.kind !== "delta" && <span className="size-2 shrink-0 rounded-[2px] bg-fg opacity-90" />}
                        <span className={cn("flex-1", on.kind === "delta" ? "text-fg-3" : "text-fg-2")}>{on.kind === "delta" ? "Running total" : on.kind === "subtotal" ? "Subtotal" : "Total"}</span>
                        <span className="pl-3 font-medium text-fg tabular">{fmt(on.total)}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {n > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Type</th>
              <th scope="col">Change</th>
              <th scope="col">Running total</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={`${s.index}-${s.label}`}>
                <th scope="row">{s.label}</th>
                <td>{kindWord(s)}</td>
                <td>{s.kind === "delta" ? signed(s.delta) : ""}</td>
                <td>{fmt(s.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
