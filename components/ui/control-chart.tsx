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

/** Round ticks covering [min, max]. A control chart never needs zero on its axis. */
function niceTicks(min: number, max: number, count: number) {
  if (max === min) [min, max] = [min - 1, max + 1];
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Number((Math.round(v / step) * step).toPrecision(12)));
  return out;
}

/* -------------------------------------------------------------------------------------------------
 * The statistics, on their own
 * -----------------------------------------------------------------------------------------------*/

export type ControlLimits = {
  /** The center line: the mean of the measurements. */
  center: number;
  /** One standard deviation, estimated from the average moving range. */
  sigma: number;
  /** Upper control limit, center + 3 sigma. */
  ucl: number;
  /** Lower control limit, center − 3 sigma. */
  lcl: number;
};

export type ControlRule = "beyond-3-sigma" | "two-of-three-beyond-2-sigma" | "eight-on-one-side" | "six-trending";

export type ControlViolation = { index: number; rules: ControlRule[] };

export const controlRules: ControlRule[] = ["beyond-3-sigma", "two-of-three-beyond-2-sigma", "eight-on-one-side", "six-trending"];

/** What each run rule means, in the words shown in the tooltip and read to screen readers. */
export const controlRuleLabels: Record<ControlRule, string> = {
  "beyond-3-sigma": "Beyond 3σ from center",
  "two-of-three-beyond-2-sigma": "2 of 3 beyond 2σ on one side",
  "eight-on-one-side": "8 in a row on one side of center",
  "six-trending": "6 in a row trending one way",
};

/**
 * Limits for an individuals chart: the mean ± 3 sigma, with sigma estimated from the
 * average moving range (MR̄ / 1.128). The moving range ignores slow drift, so one shifted
 * run does not widen the limits the way a plain standard deviation would.
 */
export function computeControlLimits(values: number[]): ControlLimits {
  const v = values.filter((x) => Number.isFinite(x));
  if (!v.length) return { center: 0, sigma: 0, ucl: 0, lcl: 0 };
  const center = v.reduce((s, x) => s + x, 0) / v.length;
  let mr = 0;
  for (let i = 1; i < v.length; i++) mr += Math.abs(v[i] - v[i - 1]);
  const sigma = v.length > 1 ? mr / (v.length - 1) / 1.128 : 0;
  return { center, sigma, ucl: center + 3 * sigma, lcl: center - 3 * sigma };
}

/**
 * The four standard run rules. Each rule flags the point that completes its pattern
 * (and every later point that keeps it going), so a signal lands where an operator would act.
 */
export function findViolations(values: number[], limits: ControlLimits, rules: ControlRule[] = controlRules): ControlViolation[] {
  const { center, sigma } = limits;
  const on = (r: ControlRule) => rules.includes(r);
  const found = new Map<number, ControlRule[]>();
  const flag = (i: number, r: ControlRule) => found.set(i, [...(found.get(i) ?? []), r]);
  let side = 0;
  let run = 0;
  let dir = 0;
  let trend = 1;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    const z = sigma > 0 ? (v - center) / sigma : 0;

    if (on("beyond-3-sigma") && (v > limits.ucl || v < limits.lcl) && limits.ucl > limits.lcl) flag(i, "beyond-3-sigma");

    if (on("two-of-three-beyond-2-sigma") && sigma > 0 && i >= 1 && Math.abs(z) > 2) {
      const s = Math.sign(z);
      let n = 0;
      for (let k = Math.max(0, i - 2); k <= i; k++) if (((values[k] - center) / sigma) * s > 2) n++;
      if (n >= 2) flag(i, "two-of-three-beyond-2-sigma");
    }

    const s = Math.sign(v - center);
    run = s !== 0 && s === side ? run + 1 : s !== 0 ? 1 : 0;
    side = s;
    if (on("eight-on-one-side") && run >= 8) flag(i, "eight-on-one-side");

    if (i > 0) {
      const d = Math.sign(v - values[i - 1]);
      trend = d !== 0 && d === dir ? trend + 1 : d !== 0 ? 2 : 1;
      dir = d;
      if (on("six-trending") && trend >= 6) flag(i, "six-trending");
    }
  }
  return [...found.entries()].sort((a, b) => a[0] - b[0]).map(([index, r]) => ({ index, rules: r }));
}

/* -------------------------------------------------------------------------------------------------
 * ControlChart
 * -----------------------------------------------------------------------------------------------*/

export type ControlDatum =
  | number
  | {
      value: number;
      /** A sample or lot name. Wins over `at`. */
      label?: string;
      /** When it was measured. Rendered with Intl in `timeZone`. */
      at?: Date | number | string;
      /** A line for the tooltip: the operator, the gauge, a tool change. */
      note?: string;
    };

export type ControlChartProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Measurements in the order they were taken. */
  data: ControlDatum[];
  /** Names the chart for screen readers. */
  label: string;
  /** Supply any of the limits to pin them (from a capability study, say). The rest are computed from the data. */
  limits?: Partial<ControlLimits>;
  /** Compute limits from only the first N points, so a later shift is judged against the settled process. */
  baseline?: number;
  /** Engineering tolerance. Drawn as dash-dot lines, never used for the run rules. */
  spec?: { upper?: number; lower?: number };
  /** Shade the 1σ and 2σ zones either side of the center line. */
  zones?: boolean;
  /** Which run rules to test. */
  rules?: ControlRule[];
  /** Plot height in pixels. */
  height?: number;
  formatValue?: (value: number) => string;
  formatX?: (datum: ControlDatum, index: number) => string;
  locale?: string;
  /** IANA zone for `at` timestamps. */
  timeZone?: string;
  loading?: boolean;
  emptyLabel?: string;
  /** Draw the line in the first time the chart scrolls into view. */
  animated?: boolean;
  /** The key above the plot. */
  legend?: boolean;
};

const valueOf = (d: ControlDatum) => (typeof d === "number" ? d : d.value);
const diamond = (x: number, y: number, r: number) => `M${x.toFixed(2)} ${(y - r).toFixed(2)}L${(x + r).toFixed(2)} ${y.toFixed(2)}L${x.toFixed(2)} ${(y + r).toFixed(2)}L${(x - r).toFixed(2)} ${y.toFixed(2)}Z`;

export function ControlChart({
  data,
  label,
  limits: limitsProp,
  baseline,
  spec,
  zones = false,
  rules = controlRules,
  height = 220,
  formatValue,
  formatX,
  locale: localeProp,
  timeZone = "UTC",
  loading = false,
  emptyLabel = "No measurements yet",
  animated = true,
  legend = true,
  className,
  ...rest
}: ControlChartProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [index, setIndex] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const descId = useId();
  const clipId = useId();

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const sigmaFmt = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1, signDisplay: "exceptZero" }), [locale]);
  const timeFmt = useMemo(
    () => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }),
    [locale, timeZone],
  );

  const n = data.length;
  const values = useMemo(() => data.map(valueOf), [data]);
  // The statistics only change with the data, never with the pointer or the width.
  const pinCenter = limitsProp?.center;
  const pinUcl = limitsProp?.ucl;
  const pinLcl = limitsProp?.lcl;
  const pinSigma = limitsProp?.sigma;
  const specUpper = spec?.upper;
  const specLower = spec?.lower;
  const stats = useMemo(() => {
    const computed = computeControlLimits(baseline ? values.slice(0, baseline) : values);
    const center = pinCenter ?? computed.center;
    const ucl = pinUcl ?? (pinSigma != null ? center + 3 * pinSigma : computed.ucl + (center - computed.center));
    const lcl = pinLcl ?? (pinSigma != null ? center - 3 * pinSigma : computed.lcl + (center - computed.center));
    const limits: ControlLimits = { center, ucl, lcl, sigma: pinSigma ?? (ucl - center) / 3 };
    const violations = findViolations(values, limits, rules);
    return { limits, violations, byIndex: new Map(violations.map((v) => [v.index, v.rules])) };
  }, [values, baseline, pinCenter, pinUcl, pinLcl, pinSigma, rules]);
  const { limits, violations, byIndex } = stats;

  // Samples from one day only need the clock on the axis; the tooltip always carries the date.
  const clockFmt = useMemo(() => {
    const at = data.map((d) => (typeof d === "number" || d.at == null ? null : new Date(d.at))).filter((d): d is Date => d != null);
    const day = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    const oneDay = at.length > 0 && day.format(at[0]) === day.format(at[at.length - 1]);
    return new Intl.DateTimeFormat(locale, oneDay ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone } : { month: "short", day: "numeric", timeZone });
  }, [data, locale, timeZone]);
  const xLabel = (i: number, long = false) => {
    const d = data[i];
    if (formatX) return formatX(d, i);
    if (typeof d !== "number" && d.label) return d.label;
    if (typeof d !== "number" && d.at != null) return (long ? timeFmt : clockFmt).format(d.at instanceof Date ? d.at : new Date(d.at));
    return long ? `Sample ${i + 1}` : String(i + 1);
  };

  const geo = useMemo(() => {
    const all = [...values, limits.ucl, limits.lcl, ...(specUpper != null ? [specUpper] : []), ...(specLower != null ? [specLower] : [])];
    const lo = n ? Math.min(...all) : 0;
    const hi = n ? Math.max(...all) : 1;
    // A little headroom so a limit never sits on the frame.
    const pad = (hi - lo || 1) * 0.06;
    const ticks = niceTicks(lo - pad, hi + pad, 5);
    const t0 = ticks[0];
    const t1 = ticks[ticks.length - 1];
    const narrow = width > 0 && width < 420;
    const refs = [
      { key: "ucl", name: "UCL", value: limits.ucl },
      { key: "cl", name: "CL", value: limits.center },
      { key: "lcl", name: "LCL", value: limits.lcl },
      ...(specUpper != null ? [{ key: "usl", name: "USL", value: specUpper }] : []),
      ...(specLower != null ? [{ key: "lsl", name: "LSL", value: specLower }] : []),
    ];
    const tickWidth = Math.max(...ticks.map((t) => fmt(t).length)) * 6.4 + 10;
    const right = n ? Math.max(...refs.map((r) => (narrow ? r.name.length : r.name.length + 1 + fmt(r.value).length))) * 6.3 + 12 : 8;
    const m = { top: 10, right, bottom: 26, left: tickWidth };
    const plotW = Math.max(0, width - m.left - m.right);
    const xAt = (i: number) => m.left + (n <= 1 ? plotW / 2 : 8 + (i / (n - 1)) * Math.max(0, plotW - 16));
    const yAt = (v: number) => m.top + height - ((v - t0) / (t1 - t0 || 1)) * height;
    const pts = values.map((v, i) => ({ x: xAt(i), y: yAt(v) }));
    const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("");
    // Margin labels step apart when two limits land within a line of each other.
    const labels = refs.map((r) => ({ ...r, y: yAt(r.value), ly: yAt(r.value) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < labels.length; i++) labels[i].ly = Math.max(labels[i].ly, labels[i - 1].ly + 12);
    for (let i = labels.length - 2; i >= 0; i--) labels[i].ly = Math.min(labels[i].ly, labels[i + 1].ly - 12);
    return { ticks, m, plotW, pts, line, labels, narrow, xAt, yAt };
  }, [values, limits, specUpper, specLower, width, height, fmt, n]);
  const { ticks, m, plotW, pts, line, labels, narrow, yAt } = geo;
  const totalH = height + m.top + m.bottom;

  // X labels: as many as fit without touching, always including the last.
  const longest = Math.max(2, ...data.map((_, i) => xLabel(i).length));
  const fit = Math.max(2, Math.floor(plotW / (longest * 6.4 + 20)));
  const stepX = Math.max(1, Math.ceil((n - 1) / (fit - 1)));
  const xTicks = n ? Array.from({ length: Math.floor((n - 1) / stepX) + 1 }, (_, k) => k * stepX) : [];
  if (xTicks.length && xTicks[xTicks.length - 1] !== n - 1) {
    if ((n - 1 - xTicks[xTicks.length - 1]) * (plotW / Math.max(1, n - 1)) < longest * 6.4 + 12) xTicks.pop();
    xTicks.push(n - 1);
  }

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const drawn = !animated || inView;

  // The crosshair: one x, sprung after the pointer, jumped for the keyboard.
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const side = useMotionValue(0);
  const tipX = useTransform([cx, side], ([x, s]: number[]) => `calc(${x}px + ${s < 0.5 ? 12 : -12}px - ${s * 100}%)`);
  const scrubbing = index != null && index < n && !empty && !skeleton;
  const wasOn = useRef(false);
  const target = scrubbing && index != null ? pts[index] : null;
  const targetX = target?.x ?? null;
  const targetY = target?.y ?? null;
  const flip = targetX != null && targetX > m.left + plotW / 2 ? 1 : 0;
  useEffect(() => {
    if (targetX == null || targetY == null) {
      wasOn.current = false;
      return;
    }
    side.jump(flip);
    if (!wasOn.current || reduce || keyboard) {
      cx.jump(targetX);
      cy.jump(targetY);
    } else {
      animate(cx, targetX, spring.follow);
      animate(cy, targetY, spring.follow);
    }
    wasOn.current = true;
  }, [targetX, targetY, flip, reduce, keyboard, cx, cy, side]);

  const nearest = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - r.left - m.left - 8) / (Math.max(1, plotW - 16) || 1);
    return Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1))));
  };

  const specText = (v: number) => (specUpper != null && v > specUpper ? "Above the upper spec limit" : specLower != null && v < specLower ? "Below the lower spec limit" : null);
  const status = (i: number) => {
    const broken = byIndex.get(i);
    const parts = [broken ? `Out of control: ${broken.map((r) => controlRuleLabels[r]).join("; ")}` : "In control"];
    const s = specText(values[i]);
    if (s) parts.push(s);
    return parts.join(". ");
  };
  const readout = (i: number) => `${xLabel(i, true)}: ${fmt(values[i])}. ${status(i)}`;
  const current = index != null && index < n ? index : n ? n - 1 : 0;
  const live = n > 0;
  const dot = n > 80 ? 1.75 : 2.5;
  const sig = (v: number) => (limits.sigma > 0 ? `${sigmaFmt.format((v - limits.center) / limits.sigma)}σ` : "–");

  return (
    <div
      ref={root}
      data-slot="control-chart"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : violations.length ? "out-of-control" : "in-control"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 flex-col gap-3 text-fg", className)}
      {...rest}
    >
      {legend && n > 0 && (
        <ul aria-label="Legend" className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11.5px] text-fg-2">
          <li className="flex items-center gap-1.5">
            <svg width="8" height="8" aria-hidden className="shrink-0 text-fg">
              <circle cx="4" cy="4" r="3" fill="currentColor" />
            </svg>
            In control
          </li>
          <li className="flex items-center gap-1.5">
            <svg width="10" height="10" aria-hidden className="shrink-0 text-danger">
              <path d={diamond(5, 5, 4.5)} fill="currentColor" />
            </svg>
            Out of control
            <span className="tabular text-fg-3">{violations.length}</span>
          </li>
          <li className="flex items-center gap-1.5">
            <svg width="14" height="8" aria-hidden className="shrink-0 text-fg-3">
              <line x1="0" x2="14" y1="4" y2="4" stroke="currentColor" strokeWidth="1" strokeDasharray="4 3" />
            </svg>
            Control limits
          </li>
          {(specUpper != null || specLower != null) && (
            <li className="flex items-center gap-1.5">
              <svg width="16" height="8" aria-hidden className="shrink-0 text-fg-3">
                <line x1="0" x2="16" y1="4" y2="4" stroke="currentColor" strokeWidth="1" strokeDasharray="7 2 1 2" />
              </svg>
              Spec limits
            </li>
          )}
        </ul>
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
          if (!n || (e.pointerType !== "mouse" && e.buttons === 0)) return;
          setKeyboard(false);
          setIndex(nearest(e));
        }}
        onPointerDown={(e) => {
          if (!n) return;
          setKeyboard(false);
          setIndex(nearest(e));
        }}
        onPointerUp={(e) => e.pointerType !== "mouse" && setIndex(null)}
        onPointerLeave={() => setIndex(null)}
        onPointerCancel={() => setIndex(null)}
        onFocus={(e) => {
          if (n && e.currentTarget.matches(":focus-visible")) {
            setKeyboard(true);
            setIndex(n - 1);
          }
        }}
        onBlur={() => setIndex(null)}
        onKeyDown={(e) => {
          if (!n) return;
          if (e.key === "Escape" && index != null) {
            e.preventDefault();
            setIndex(null);
            return;
          }
          const from = index ?? n - 1;
          const back = e.key === "ArrowLeft" || e.key === "ArrowDown";
          const fwd = e.key === "ArrowRight" || e.key === "ArrowUp";
          let to: number | undefined;
          if ((back || fwd) && e.shiftKey) {
            // Shift jumps signal to signal, so a long run can be reviewed in a few presses.
            const hit = back ? [...violations].reverse().find((v) => v.index < from) : violations.find((v) => v.index > from);
            to = hit?.index ?? from;
          } else if (back) to = Math.max(0, from - 1);
          else if (fwd) to = Math.min(n - 1, from + 1);
          else if (e.key === "Home") to = 0;
          else if (e.key === "End") to = n - 1;
          else if (e.key === "PageDown") to = Math.max(0, from - 10);
          else if (e.key === "PageUp") to = Math.min(n - 1, from + 10);
          if (to == null) return;
          e.preventDefault();
          setKeyboard(true);
          setIndex(to);
        }}
      >
        <span id={descId} className="sr-only">
          {n
            ? `${n} measurements. Center line ${fmt(limits.center)}, upper control limit ${fmt(limits.ucl)}, lower control limit ${fmt(limits.lcl)}. ${
                violations.length ? `${violations.length} out of control.` : "All in control."
              } Arrow keys read each point; with Shift they jump between out-of-control points.`
            : emptyLabel}
        </span>

        {width > 0 && (
          <>
            <svg width={width} height={totalH} aria-hidden className={cn("block overflow-visible transition-opacity duration-200", loading && n > 0 && "opacity-50")}>
              <defs>
                <clipPath id={clipId}>
                  <rect x={m.left} y={m.top} width={plotW} height={height} />
                </clipPath>
              </defs>

              {ticks.map((t) => {
                const y = Math.round(yAt(t)) + 0.5;
                return <line key={t} x1={m.left} x2={m.left + plotW} y1={y} y2={y} className="stroke-line" strokeWidth={1} />;
              })}

              {skeleton && (
                <path
                  d={Array.from({ length: 12 }, (_, i) => `${i ? "L" : "M"}${(m.left + 8 + (i / 11) * (plotW - 16)).toFixed(1)} ${(m.top + height * (0.5 + 0.22 * Math.sin(i * 2.3))).toFixed(1)}`).join("")}
                  fill="none"
                  strokeWidth={1.5}
                  className="stroke-fg/[0.08] motion-safe:animate-pulse-soft"
                />
              )}

              {n > 0 && (
                <>
                  {/* Zones A and B: the further from center, the deeper the wash. Zone C stays clear. */}
                  {zones && limits.sigma > 0 && (
                    <g clipPath={`url(#${clipId})`}>
                      {[1, -1].flatMap((s) =>
                        [
                          { from: 2, to: 3, ink: "fill-fg/[0.1]" },
                          { from: 1, to: 2, ink: "fill-fg/[0.05]" },
                        ].map((z) => {
                          const a = yAt(limits.center + s * z.from * limits.sigma);
                          const b = yAt(limits.center + s * z.to * limits.sigma);
                          return <rect key={`${s}${z.from}`} x={m.left} width={plotW} y={Math.min(a, b)} height={Math.abs(a - b)} className={z.ink} />;
                        }),
                      )}
                    </g>
                  )}

                  {labels.map((r) => {
                    const y = Math.round(r.y) + 0.5;
                    return (
                      <line
                        key={r.key}
                        x1={m.left}
                        x2={m.left + plotW}
                        y1={y}
                        y2={y}
                        className="stroke-fg-3"
                        strokeWidth={1}
                        strokeDasharray={r.key === "cl" ? undefined : r.key === "ucl" || r.key === "lcl" ? "4 3" : "7 2 1 2"}
                        strokeOpacity={r.key === "cl" ? 0.7 : 1}
                      />
                    );
                  })}

                  <motion.path
                    d={line}
                    fill="none"
                    className="stroke-fg"
                    strokeOpacity={0.45}
                    strokeWidth={1.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    initial={false}
                    animate={{ pathLength: drawn ? 1 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.4, ease: ease.outQuart }}
                  />

                  <motion.g initial={false} animate={{ opacity: drawn ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.2, delay: reduce || !animated ? 0 : 0.2 }}>
                    {pts.map((p, i) =>
                      byIndex.has(i) ? null : <circle key={i} cx={p.x} cy={p.y} r={dot} className="fill-fg" />,
                    )}
                    {/* Signals last, so a diamond is never hidden under a neighbor. */}
                    {violations.map((v) => (
                      <path key={v.index} d={diamond(pts[v.index].x, pts[v.index].y, 5)} className="fill-danger stroke-raised" strokeWidth={1.5} strokeLinejoin="round" />
                    ))}
                  </motion.g>

                  {/* Crosshair and a ring on the point being read: the focus mark. */}
                  <motion.g initial={false} animate={{ opacity: scrubbing ? 1 : 0 }} transition={{ duration: 0.1 }}>
                    <motion.line y1={m.top} y2={m.top + height} x1={cx} x2={cx} className="stroke-fg/25" strokeWidth={1} />
                    <motion.circle cx={cx} cy={cy} r={8} fill="none" className={index != null && byIndex.has(index) ? "stroke-danger" : "stroke-fg-2"} strokeWidth={1.25} />
                  </motion.g>
                </>
              )}
            </svg>

            <div aria-hidden className="pointer-events-none absolute inset-0 text-2xs text-fg-3 tabular">
              {n > 0 &&
                ticks.map((t) => (
                  <span key={t} className="absolute left-0 -translate-y-1/2 whitespace-nowrap pr-2 text-right" style={{ width: m.left, top: yAt(t) }}>
                    {fmt(t)}
                  </span>
                ))}
              {n > 0 &&
                labels.map((r) => (
                  <span key={r.key} className="absolute flex -translate-y-1/2 items-baseline gap-1 whitespace-nowrap pl-2 font-mono text-[10.5px] leading-3" style={{ left: m.left + plotW, top: r.ly }}>
                    <span className="text-fg-2">{r.name}</span>
                    {!narrow && <span className="text-fg-3">{fmt(r.value)}</span>}
                  </span>
                ))}
              {zones &&
                n > 0 &&
                limits.sigma > 0 &&
                Math.abs(yAt(limits.center + limits.sigma) - yAt(limits.center)) >= 13 &&
                [
                  { z: "A", at: 2.5 },
                  { z: "B", at: 1.5 },
                  { z: "C", at: 0.5 },
                  { z: "C", at: -0.5 },
                  { z: "B", at: -1.5 },
                  { z: "A", at: -2.5 },
                ].map((z) => (
                  <span key={z.at} className="absolute -translate-y-1/2 font-mono text-[9.5px] leading-none text-fg-4" style={{ left: m.left + 4, top: yAt(limits.center + z.at * limits.sigma) }}>
                    {z.z}
                  </span>
                ))}
              {xTicks.map((i) => (
                <span
                  key={i}
                  className={cn("absolute -translate-x-1/2 whitespace-nowrap text-[11px] transition-colors duration-150", index === i ? "text-fg" : "text-fg-3")}
                  style={{ left: pts[i]?.x, top: m.top + height + 8 }}
                >
                  {xLabel(i)}
                </span>
              ))}
            </div>

            {(empty || skeleton) && (
              <div className="absolute grid place-items-center text-[12.5px] text-fg-3" style={{ left: m.left, top: m.top, width: plotW, height }} role={empty ? "status" : undefined}>
                {empty ? emptyLabel : <span className="sr-only">Loading chart</span>}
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
                  <div className="min-w-[148px] max-w-[236px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    <div className="mb-1.5 whitespace-nowrap text-[11.5px] text-fg-2">{xLabel(index, true)}</div>
                    <div className="flex flex-col gap-1 text-[12px]">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="flex-1 text-fg-2">Value</span>
                        <span className="pl-3 font-medium text-fg tabular">{fmt(values[index])}</span>
                      </div>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="flex-1 text-fg-2">From center</span>
                        <span className="pl-3 text-fg-2 tabular">{sig(values[index])}</span>
                      </div>
                    </div>
                    {(byIndex.has(index) || specText(values[index])) && (
                      <div className="mt-1.5 flex flex-col gap-1 border-t border-line pt-1.5 text-[11.5px] leading-4">
                        {byIndex.get(index)?.map((r) => (
                          <div key={r} className="flex items-start gap-1.5 text-danger">
                            <svg width="8" height="8" aria-hidden className="mt-1 shrink-0">
                              <path d={diamond(4, 4, 4)} fill="currentColor" />
                            </svg>
                            {controlRuleLabels[r]}
                          </div>
                        ))}
                        {specText(values[index]) && <div className="pl-[14px] text-fg-2">{specText(values[index])}</div>}
                      </div>
                    )}
                    {typeof data[index] !== "number" && (data[index] as { note?: string }).note && (
                      <div className="mt-1.5 border-t border-line pt-1.5 text-[11.5px] leading-4 text-fg-3">{(data[index] as { note?: string }).note}</div>
                    )}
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
              <th scope="col">Sample</th>
              <th scope="col">Value</th>
              <th scope="col">From center</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map((_, i) => (
              <tr key={i}>
                <th scope="row">{xLabel(i, true)}</th>
                <td>{fmt(values[i])}</td>
                <td>{sig(values[i])}</td>
                <td>{status(i)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
