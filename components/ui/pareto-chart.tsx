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

/** Round tick values from zero up to, but never past, max. */
function niceTicks(max: number, count = 4) {
  const raw = (max || 1) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 1e-6; v += step) ticks.push(Math.round(v / step) * step);
  return ticks;
}

// A column from the baseline, rounded only at the top. The command structure never
// changes, so Motion can morph one bar into another.
function barPath(x0: number, x1: number, base: number, top: number, radius: number) {
  const r = Math.max(0, Math.min(radius, base - top, (x1 - x0) / 2));
  const f = (n: number) => n.toFixed(2);
  return `M${f(x0)} ${f(base)}L${f(x0)} ${f(top + r)}Q${f(x0)} ${f(top)} ${f(x0 + r)} ${f(top)}L${f(x1 - r)} ${f(top)}Q${f(x1)} ${f(top)} ${f(x1)} ${f(top + r)}L${f(x1)} ${f(base)}Z`;
}

/* -------------------------------------------------------------------------------------------------
 * The ranking, on its own
 * -----------------------------------------------------------------------------------------------*/

export type ParetoRow = {
  category: string;
  value: number;
  /** This category's part of the total, 0 to 1. */
  share: number;
  /** Running total through this category, 0 to 1. */
  cumulative: number;
  /** One of the few categories that together reach the threshold. */
  vital: boolean;
  /** The folded tail. Always last, never vital. */
  other: boolean;
  /** How many categories were folded into this row. */
  folded: number;
};

export type ParetoOptions = {
  /** The cumulative share that separates the vital few from the rest. */
  threshold?: number;
  /** Keep at most this many bars, folding the smallest into one. */
  maxBars?: number;
  /** Fold categories below this share of the total (0 to 1). */
  minShare?: number;
  otherLabel?: string;
};

/** Sorts descending, folds the tail, and marks the smallest set of categories that reaches the threshold. */
export function computePareto(items: { category: string; value: number }[], { threshold = 0.8, maxBars, minShare, otherLabel = "Other" }: ParetoOptions = {}): ParetoRow[] {
  const sorted = items.filter((d) => Number.isFinite(d.value) && d.value > 0).sort((a, b) => b.value - a.value);
  const total = sorted.reduce((s, d) => s + d.value, 0);
  if (!total) return [];
  let keep = sorted.length;
  if (minShare != null) keep = sorted.findIndex((d) => d.value / total < minShare) === -1 ? keep : sorted.findIndex((d) => d.value / total < minShare);
  if (maxBars != null && sorted.length > maxBars) keep = Math.min(keep, Math.max(1, maxBars - 1));
  // Folding a single category would only rename it.
  if (sorted.length - keep < 2) keep = sorted.length;
  const head = sorted.slice(0, keep);
  const tail = sorted.slice(keep);
  let acc = 0;
  let reached = false;
  const rows: ParetoRow[] = head.map((d) => {
    acc += d.value;
    const vital = !reached;
    if (acc / total >= threshold - 1e-9) reached = true;
    return { category: d.category, value: d.value, share: d.value / total, cumulative: acc / total, vital, other: false, folded: 0 };
  });
  if (tail.length) {
    const value = tail.reduce((s, d) => s + d.value, 0);
    rows.push({ category: otherLabel, value, share: value / total, cumulative: 1, vital: false, other: true, folded: tail.length });
  }
  return rows;
}

/* -------------------------------------------------------------------------------------------------
 * ParetoChart
 * -----------------------------------------------------------------------------------------------*/

export type ParetoChartProps<T extends Record<string, unknown>> = Omit<React.ComponentProps<"div">, "children"> &
  ParetoOptions & {
    /** One object per cause, in any order. */
    data: T[];
    /** The field that names each cause. */
    categoryKey: keyof T & string;
    /** The field that holds its count, minutes or cost. */
    valueKey: keyof T & string;
    /** Names the chart for screen readers. */
    label: string;
    /** The words on the bracket over the leading bars. */
    vitalLabel?: string;
    /** Plot height in pixels. */
    height?: number;
    formatValue?: (value: number) => string;
    formatCategory?: (category: string) => string;
    locale?: string;
    /** Bars become buttons: Enter, Space or a click calls this with the row. */
    onBarClick?: (row: ParetoRow, index: number) => void;
    loading?: boolean;
    emptyLabel?: string;
    /** Grow the bars and draw the line the first time the chart scrolls into view. */
    animated?: boolean;
  };

export function ParetoChart<T extends Record<string, unknown>>({
  data,
  categoryKey,
  valueKey,
  label,
  threshold = 0.8,
  maxBars,
  minShare,
  otherLabel = "Other",
  vitalLabel = "Vital few",
  height = 220,
  formatValue,
  formatCategory = (c) => c,
  locale: localeProp,
  onBarClick,
  loading = false,
  emptyLabel = "No data for this period",
  animated = true,
  className,
  ...rest
}: ParetoChartProps<T>) {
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

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const pct = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
    const fine = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
    return { axis: (v: number) => nf.format(v), value: (v: number) => fine.format(v) };
  }, [locale]);

  const rows = useMemo(
    () => computePareto(data.map((d) => ({ category: String(d[categoryKey]), value: Number(d[valueKey]) })), { threshold, maxBars, minShare, otherLabel }),
    [data, categoryKey, valueKey, threshold, maxBars, minShare, otherLabel],
  );
  const n = rows.length;
  const catLabel = (i: number) => (rows[i].other ? rows[i].category : formatCategory(rows[i].category));

  const geo = useMemo(() => {
    const total = rows.reduce((s, r) => s + r.value, 0);
    const ticks = niceTicks(total || 1, 4);
    const tickWidth = Math.max(...ticks.map((t) => fmt(t).length)) * 6.4 + 10;
    const left = tickWidth;
    const right = 40;
    const plotW = Math.max(0, width - left - right);
    const band = plotW / Math.max(1, rows.length);
    const longest = Math.max(4, ...rows.map((r) => (r.other ? r.category : formatCategory(r.category)).length));
    // Names matter on a Pareto, so they tilt rather than thin out when the bands get narrow.
    const tilt = rows.length > 0 && longest * 6.2 > band - 6;
    const m = { top: 28, right, bottom: tilt ? Math.min(longest, 18) * 6.2 * 0.64 + 16 : 26, left };
    const y = (v: number) => m.top + height - (v / (total || 1)) * height;
    const base = m.top + height;
    const barW = Math.max(2, Math.min(36, band * 0.68));
    const bars = rows.map((r, i) => {
      const c = m.left + (i + 0.5) * band;
      return { c, x0: c - barW / 2, x1: c + barW / 2, top: y(r.value), d: barPath(c - barW / 2, c + barW / 2, base, y(r.value), 3), d0: barPath(c - barW / 2, c + barW / 2, base, base, 3), cy: y(r.cumulative * total) };
    });
    const line = bars.map((b, i) => `${i ? "L" : "M"}${b.c.toFixed(2)} ${b.cy.toFixed(2)}`).join("");
    const vital = rows.filter((r) => r.vital).length;
    return { total, ticks, m, plotW, band, tilt, y, base, bars, line, vital, barW };
  }, [rows, width, height, fmt, formatCategory]);
  const { total, ticks, m, plotW, band, tilt, y, base, bars, line, vital } = geo;
  const totalH = height + m.top + m.bottom;
  const cutY = y(threshold * total);

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const drawn = !animated || inView;
  const [settled, setSettled] = useState(!animated);
  useEffect(() => {
    if (!drawn || settled) return;
    const t = window.setTimeout(() => setSettled(true), 500);
    return () => window.clearTimeout(t);
  }, [drawn, settled]);
  const active = hover ?? focus;
  const clickable = !!onBarClick;

  const indexAt = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - m.left) / (band || 1));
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

  // The tooltip sits beside the bar, on the side with more room, and glides between bars.
  const tx = useMotionValue(0);
  const ts = useMotionValue(0);
  const tipLeft = useTransform(tx, (v) => `${v}px`);
  const tipShift = useTransform(ts, (v) => `${-v * 100}%`);
  const tipVisible = active != null && active < n && !skeleton;
  const toRight = tipVisible && active != null ? bars[active].c < width / 2 : true;
  const ax = tipVisible && active != null ? (toRight ? bars[active].x1 + 10 : bars[active].x0 - 10) : null;
  const wasVisible = useRef(false);
  const keyboard = focus != null && hover == null;
  useEffect(() => {
    if (ax == null) {
      wasVisible.current = false;
      return;
    }
    if (!wasVisible.current || reduce || keyboard) {
      tx.jump(ax);
      ts.jump(toRight ? 0 : 1);
    } else {
      animate(tx, ax, spring.follow);
      animate(ts, toRight ? 0 : 1, spring.follow);
    }
    wasVisible.current = true;
  }, [ax, toRight, reduce, keyboard, tx, ts]);

  const describe = (i: number) => {
    const r = rows[i];
    return `${catLabel(i)}${r.other ? `, ${r.folded} smaller categories` : ""}: ${fmt(r.value)}, ${pct.value(r.share)} of the total, ${pct.value(r.cumulative)} cumulative${r.vital ? `, ${vitalLabel.toLowerCase()}` : ""}`;
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let to: number | undefined;
    if (next) to = Math.min(n - 1, Math.max(0, i + next));
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    else if ((e.key === "Enter" || e.key === " ") && onBarClick) {
      e.preventDefault();
      onBarClick(rows[i], i);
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

  // The bracket spans the vital few; its label stays inside the plot when the span is short.
  const bx0 = vital ? bars[0].x0 - 3 : 0;
  const bx1 = vital ? bars[vital - 1].x1 + 3 : 0;
  const vitalText = vital ? `${vitalLabel} · ${vital} of ${n}, ${pct.axis(rows[vital - 1].cumulative)}` : "";
  const cutPct = pct.axis(threshold);
  const rightTicks = [0, 0.5, 1].filter((t) => Math.abs(t - threshold) > 0.09);

  return (
    <div
      ref={root}
      data-slot="pareto-chart"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 select-none flex-col text-fg", className)}
      {...rest}
    >
      <div ref={measure} className="relative w-full" style={{ height: totalH }}>
        {width > 0 && (
          <>
            <svg
              width={width}
              height={totalH}
              role="group"
              aria-label={label}
              aria-roledescription="Pareto chart"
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
              onClick={(e) => {
                if (!onBarClick) return;
                const r = e.currentTarget.getBoundingClientRect();
                const i = Math.floor((e.clientX - r.left - m.left) / (band || 1));
                if (i >= 0 && i < n) onBarClick(rows[i], i);
              }}
            >
              <g aria-hidden>
                <AnimatePresence initial={false}>
                  {(n ? ticks : [0]).map((t) => {
                    const p = Math.round(y(t)) + 0.5;
                    return (
                      <motion.line
                        key={t}
                        x1={m.left}
                        x2={m.left + plotW}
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
                  {[0.82, 0.55, 0.38, 0.24, 0.16, 0.1, 0.06].map((f, i) => {
                    const size = plotW / 7;
                    const w = Math.min(36, size * 0.68);
                    const c = m.left + (i + 0.5) * size;
                    return <path key={i} d={barPath(c - w / 2, c + w / 2, base, base - f * height * 0.6, 3)} className="fill-fg/[0.06]" />;
                  })}
                </g>
              )}

              {bars.map((b, i) => {
                const dim = active != null && active !== i;
                return (
                  <g
                    key={rows[i].category}
                    data-index={i}
                    data-vital={rows[i].vital || undefined}
                    tabIndex={i === tabbable ? 0 : -1}
                    role={clickable ? "button" : "img"}
                    aria-label={describe(i)}
                    aria-describedby={active === i ? tooltipId : undefined}
                    className={cn("outline-none transition-opacity duration-150", clickable && "cursor-pointer")}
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
                    {focus === i && <rect aria-hidden x={m.left + i * band + 2} y={m.top - 4} width={Math.max(0, band - 4)} height={height + 8} rx={6} fill="none" className="stroke-fg-3" strokeWidth={1} />}
                    <motion.path
                      className="fill-fg"
                      fillOpacity={rows[i].vital ? 0.9 : 0.28}
                      initial={false}
                      animate={{ d: drawn ? b.d : b.d0 }}
                      transition={reduce ? { duration: 0 } : !settled ? { duration: 0.36, ease: ease.out } : { duration: 0.3, ease: ease.inOut }}
                    />
                  </g>
                );
              })}

              {n > 0 && (
                <g aria-hidden style={{ pointerEvents: "none" }}>
                  {/* The cut: where the cumulative line is read against the threshold. */}
                  <line x1={m.left} x2={m.left + plotW} y1={Math.round(cutY) + 0.5} y2={Math.round(cutY) + 0.5} className="stroke-fg-3" strokeWidth={1} strokeDasharray="4 3" />
                  {vital > 0 && vital < n && (
                    <line x1={Math.round(m.left + vital * band) + 0.5} x2={Math.round(m.left + vital * band) + 0.5} y1={m.top - 6} y2={base} className="stroke-line-2" strokeWidth={1} strokeDasharray="2 3" />
                  )}
                  {vital > 0 && <path d={`M${bx0.toFixed(1)} ${m.top - 6}V${m.top - 10.5}H${bx1.toFixed(1)}V${m.top - 6}`} fill="none" className="stroke-fg-3" strokeWidth={1} />}

                  <motion.path
                    d={line}
                    fill="none"
                    className="stroke-fg-2"
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    initial={false}
                    animate={{ pathLength: drawn ? 1 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.3, ease: ease.outQuart, delay: reduce || settled ? 0 : 0.1 }}
                  />
                  <motion.g initial={false} animate={{ opacity: drawn ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.15, delay: reduce || settled ? 0 : 0.25 }}>
                    {bars.map((b, i) => (
                      <circle key={rows[i].category} cx={b.c} cy={b.cy} r={active === i ? 4 : 3} className={cn("stroke-fg-2", rows[i].vital && i === vital - 1 ? "fill-fg" : "fill-raised")} strokeWidth={1.5} />
                    ))}
                  </motion.g>
                </g>
              )}
            </svg>

            {/* Text is HTML so it inherits the type, truncates, and never scales with the SVG. */}
            <div aria-hidden className="pointer-events-none absolute inset-0 text-2xs text-fg-3 tabular">
              {n > 0 &&
                ticks.map((t) => (
                  <span key={t} className="absolute left-0 -translate-y-1/2 whitespace-nowrap pr-2 text-right" style={{ width: m.left, top: y(t) }}>
                    {fmt(t)}
                  </span>
                ))}
              {n > 0 &&
                rightTicks.map((t) => (
                  <span key={t} className="absolute -translate-y-1/2 whitespace-nowrap pl-2" style={{ left: m.left + plotW, top: y(t * total) }}>
                    {pct.axis(t)}
                  </span>
                ))}
              {n > 0 && (
                <span className="absolute -translate-y-1/2 whitespace-nowrap pl-2 font-medium text-fg" style={{ left: m.left + plotW, top: cutY }}>
                  {cutPct}
                </span>
              )}
              {vital > 0 && (
                <span className="absolute top-0 whitespace-nowrap text-[11px] leading-[14px] text-fg-2" style={bx0 + vitalText.length * 5.9 > width ? { right: 0 } : { left: bx0 }}>
                  {vitalText}
                </span>
              )}
              {rows.map((r, i) => {
                const on = active === i;
                return tilt ? (
                  <span
                    key={r.category}
                    className={cn("absolute max-w-[112px] origin-top-right -translate-x-full -rotate-40 truncate text-[11px] leading-none transition-colors duration-150", on ? "text-fg" : r.vital ? "text-fg-2" : "text-fg-3")}
                    style={{ left: bars[i].c + 4, top: base + 8 }}
                  >
                    {catLabel(i)}
                  </span>
                ) : (
                  <span
                    key={r.category}
                    className={cn("absolute -translate-x-1/2 truncate text-center text-[11px] transition-colors duration-150", on ? "text-fg" : r.vital ? "text-fg-2" : "text-fg-3")}
                    style={{ left: bars[i].c, top: base + 8, maxWidth: band }}
                  >
                    {catLabel(i)}
                  </span>
                );
              })}
            </div>

            {(empty || skeleton) && (
              <div className="absolute grid place-items-center text-[12.5px] text-fg-3" style={{ left: m.left, top: m.top, width: plotW, height }} role={empty ? "status" : undefined}>
                {empty ? emptyLabel : <span className="sr-only">Loading chart</span>}
              </div>
            )}

            <AnimatePresence>
              {tipVisible && active != null && (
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
                    <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[11.5px] text-fg-2">
                      <span className="max-w-[160px] truncate">{catLabel(active)}</span>
                      {rows[active].vital && <span className="shrink-0 text-fg-3">{vitalLabel}</span>}
                    </div>
                    <div className="flex flex-col gap-1 text-[12px]">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="size-2 shrink-0 rounded-[2px] bg-fg" style={{ opacity: rows[active].vital ? 0.9 : 0.28 }} />
                        <span className="flex-1 text-fg-2">Value</span>
                        <span className="pl-3 font-medium text-fg tabular">{fmt(rows[active].value)}</span>
                      </div>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="w-2 shrink-0" />
                        <span className="flex-1 text-fg-2">Share</span>
                        <span className="pl-3 text-fg tabular">{pct.value(rows[active].share)}</span>
                      </div>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <svg width="8" height="8" aria-hidden className="shrink-0">
                          <circle cx="4" cy="4" r="3" className="fill-raised stroke-fg-2" strokeWidth="1.5" />
                        </svg>
                        <span className="flex-1 text-fg-2">Cumulative</span>
                        <span className="pl-3 text-fg tabular">{pct.value(rows[active].cumulative)}</span>
                      </div>
                    </div>
                    {rows[active].other && <div className="mt-1.5 border-t border-line pt-1.5 text-[11.5px] text-fg-3">{rows[active].folded} smaller categories</div>}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {/* The same data for people who can't see the plot. */}
      {n > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Value</th>
              <th scope="col">Share</th>
              <th scope="col">Cumulative</th>
              <th scope="col">Group</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.category}>
                <th scope="row">{catLabel(i)}</th>
                <td>{fmt(r.value)}</td>
                <td>{pct.value(r.share)}</td>
                <td>{pct.value(r.cumulative)}</td>
                <td>{r.vital ? vitalLabel : r.other ? `${r.folded} categories folded` : "Remainder"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
