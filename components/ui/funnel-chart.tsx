"use client";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ArrowDown, Warning } from "@/lib/icons";
import { ease } from "@/lib/motion";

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

export type FunnelStage = { label: string; value: number };

export type FunnelStep = FunnelStage & {
  index: number;
  /** This stage as a share of the first stage, 0 to 1. */
  share: number;
  /** This stage as a share of the one before it, 0 to 1. null for the first stage. */
  conversion: number | null;
  /** How many were lost since the stage before. */
  lost: number;
  /** True for the step with the lowest conversion. */
  largestDrop: boolean;
};

/** Shares, step conversions and the largest drop, for when the numbers feed something other than the chart. */
export function computeFunnel(data: FunnelStage[]): FunnelStep[] {
  const first = data[0]?.value || 0;
  const steps = data.map((d, index) => {
    const prev = index > 0 ? data[index - 1].value : null;
    const value = Number.isFinite(d.value) ? Math.max(0, d.value) : 0;
    return {
      label: d.label,
      value,
      index,
      share: first > 0 ? value / first : 0,
      conversion: prev == null ? null : prev > 0 ? value / prev : 0,
      lost: prev == null ? 0 : Math.max(0, prev - value),
      largestDrop: false,
    };
  });
  let worst = -1;
  steps.forEach((s, i) => {
    if (s.conversion != null && s.conversion < 1 && (worst < 0 || s.conversion < (steps[worst].conversion as number))) worst = i;
  });
  if (worst >= 0 && steps.length > 2) steps[worst].largestDrop = true;
  return steps;
}

export type FunnelChartProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The stages in order, first to last. */
  data: FunnelStage[];
  /** Names the chart for screen readers. */
  label: string;
  /** center draws the classic funnel; left reads like a ranked bar list and compares lengths more easily. */
  align?: "center" | "left";
  /** Bar thickness in pixels. */
  barHeight?: number;
  formatValue?: (value: number) => string;
  locale?: string;
  /** Mark the step that loses the largest share, with a warning tone, an icon and the words. */
  flagLargestDrop?: boolean;
  /** Stages become buttons: Enter, Space or a click calls this with the stage. */
  onStageClick?: (stage: FunnelStep, index: number) => void;
  /** The index of the stage that is filtering the page, if any. */
  selected?: number | null;
  loading?: boolean;
  emptyLabel?: string;
  /** Grow the bars, top to bottom, the first time the chart scrolls into view. */
  animated?: boolean;
};

export function FunnelChart({
  data,
  label,
  align = "center",
  barHeight = 24,
  formatValue,
  locale: localeProp,
  flagLargestDrop = true,
  onStageClick,
  selected = null,
  loading = false,
  emptyLabel = "Nothing in the pipeline yet",
  animated = true,
  className,
  ...rest
}: FunnelChartProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [rover, setRover] = useState(0);

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale);
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const pf = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }), [locale]);

  const steps = useMemo(() => computeFunnel(data), [data]);
  const n = steps.length;
  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const shown = !animated || inView;
  const active = hover ?? focus;
  const clickable = !!onStageClick;

  // Column widths are estimated from the longest strings, so every row lines up without measuring each one.
  const labelNeed = Math.max(48, ...steps.map((s) => s.label.length * 6.7 + 14));
  const stacked = width > 0 && labelNeed > width * 0.3;
  const labelW = stacked ? 0 : labelNeed;
  const countW = Math.max(24, ...steps.map((s) => fmt(s.value).length * 7.2 + 4));
  const centered = align === "center";
  // Lengths share one linear scale. It is the first stage's count unless a later stage is larger.
  const top = Math.max(1, ...steps.map((s) => s.value));
  const extent = (value: number) => {
    const w = Math.max((value / top) * 100, 0.6);
    return centered ? [(100 - w) / 2, (100 + w) / 2] : [0, w];
  };

  const describe = (s: FunnelStep) =>
    `${s.label}: ${fmt(s.value)}` + (s.conversion == null ? "" : `, ${pf.format(s.share)} of ${steps[0].label}, ${pf.format(s.conversion)} of the previous stage${s.largestDrop && flagLargestDrop ? ", the largest drop" : ""}`);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const next = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let to: number | undefined;
    if (next) to = Math.min(n - 1, Math.max(0, i + next));
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    else if ((e.key === "Enter" || e.key === " ") && onStageClick) {
      e.preventDefault();
      return onStageClick(steps[i], i);
    }
    if (to == null) return;
    e.preventDefault();
    root.current?.querySelector<HTMLElement>(`[data-index="${to}"]`)?.focus();
  };
  const tabbable = Math.min(rover, Math.max(0, n - 1));
  const delay = (i: number) => (reduce ? 0 : Math.min(i * 0.04, 0.16));

  return (
    <div
      ref={root}
      data-slot="funnel-chart"
      data-align={align}
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("w-full min-w-0 select-none text-fg", className)}
      {...rest}
    >
      <div ref={measure} className={cn("relative w-full transition-opacity duration-200", loading && n > 0 && "opacity-50")}>
        {skeleton && (
          <div aria-hidden className="flex flex-col gap-[22px] motion-safe:animate-pulse-soft">
            {[100, 78, 60, 41].map((w) => (
              <div key={w} className="flex" style={{ height: barHeight, justifyContent: centered ? "center" : "flex-start" }}>
                <div className="rounded-[3px] bg-fg/[0.07]" style={{ width: `${w}%` }} />
              </div>
            ))}
            <span className="sr-only">Loading chart</span>
          </div>
        )}
        {empty && (
          <div role="status" className="grid h-32 place-items-center text-[12.5px] text-fg-3">
            {emptyLabel}
          </div>
        )}

        {n > 0 && width > 0 && (
          <ol aria-label={label} className="flex flex-col" onPointerLeave={() => setHover(null)}>
            {steps.map((s, i) => {
              const [l, r] = extent(s.value);
              const [pl, pr] = i > 0 ? extent(steps[i - 1].value) : [0, 0];
              const dim = active != null ? active !== i : selected != null && selected !== i;
              const flagged = s.largestDrop && flagLargestDrop;
              const lit = active === i;
              return (
                <li key={`${i}-${s.label}`} className="flex flex-col">
                  {i > 0 && (
                    // The gap between two stages: a wedge from one bar's ends to the next, and how many made it across.
                    <motion.div
                      aria-hidden
                      className="flex items-stretch"
                      style={{ height: 24 }}
                      initial={false}
                      animate={{ opacity: shown ? 1 : 0 }}
                      transition={{ duration: 0.2, delay: delay(i) + (reduce ? 0 : 0.12) }}
                    >
                      {labelW > 0 && <span className="shrink-0" style={{ width: labelW }} />}
                      <span className="relative min-w-0 flex-1">
                        {/* Stacked, the next stage's name sits between the bars, so the wedge would point at text: only the figure stays. */}
                        <svg className={cn("absolute inset-0 size-full", stacked && "hidden")} viewBox="0 0 100 24" preserveAspectRatio="none">
                          <polygon
                            points={`${pl},0 ${pr},0 ${r},24 ${l},24`}
                            className={cn("transition-[fill-opacity] duration-150", flagged ? "fill-warning" : "fill-fg")}
                            fillOpacity={flagged ? (lit ? 0.22 : 0.14) : lit ? 0.12 : 0.06}
                          />
                        </svg>
                        <span
                          className={cn(
                            "absolute inset-y-0 flex items-center gap-1 whitespace-nowrap text-[11px] tabular",
                            centered ? "left-1/2 -translate-x-1/2" : "left-2",
                            flagged ? "text-warning" : lit ? "text-fg" : "text-fg-2",
                          )}
                        >
                          {flagged ? <Warning size={12} className="shrink-0" /> : <ArrowDown size={11} className="shrink-0 text-fg-4" />}
                          <span className={cn(flagged && "font-medium")}>{pf.format(s.conversion ?? 0)}</span>
                          {flagged && width >= 230 && <span>· largest drop</span>}
                          {stacked && s.lost > 0 && !flagged && <span className="text-fg-4">· −{fmt(s.lost)}</span>}
                        </span>
                      </span>
                      {!stacked && (
                        <span className="flex shrink-0 items-center justify-end pl-3 text-[11px] text-fg-4 tabular" style={{ width: countW + 12 + 46 }}>
                          {s.lost > 0 && <span style={{ marginRight: 46 }}>−{fmt(s.lost)}</span>}
                        </span>
                      )}
                    </motion.div>
                  )}

                  <div
                    data-index={i}
                    data-selected={selected === i || undefined}
                    data-flagged={flagged || undefined}
                    role={clickable ? "button" : "img"}
                    aria-pressed={clickable ? selected === i : undefined}
                    aria-label={describe(s)}
                    tabIndex={i === tabbable ? 0 : -1}
                    className={cn(
                      "group/stage relative flex rounded-md outline-none transition-[opacity,scale] duration-150",
                      "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
                      stacked ? "flex-col gap-1" : "items-center",
                      clickable && "cursor-pointer active:scale-[0.995]",
                      dim && "opacity-55",
                    )}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                    onClick={() => onStageClick?.(s, i)}
                    onFocus={(e) => {
                      setRover(i);
                      if (e.currentTarget.matches(":focus-visible")) setFocus(i);
                    }}
                    onBlur={() => setFocus(null)}
                    onKeyDown={(e) => onKey(e, i)}
                  >
                    {stacked ? (
                      <span aria-hidden className="flex items-baseline justify-between gap-3">
                        <span className={cn("min-w-0 truncate text-[12px]", lit || selected === i ? "text-fg" : "text-fg-2")}>{s.label}</span>
                        <span className="flex shrink-0 items-baseline gap-2 tabular">
                          <span className="text-[12.5px] font-medium text-fg">{fmt(s.value)}</span>
                          <span className="w-10 text-right text-[11.5px] text-fg-3">{pf.format(s.share)}</span>
                        </span>
                      </span>
                    ) : (
                      <span aria-hidden className={cn("shrink-0 truncate pr-3 text-[12px] transition-colors duration-150", lit || selected === i ? "text-fg" : "text-fg-2")} style={{ width: labelW }}>
                        {s.label}
                      </span>
                    )}
                    <span aria-hidden className={cn("relative block min-w-0", stacked ? "w-full" : "flex-1")} style={{ height: barHeight }}>
                      <motion.span
                        className="absolute inset-y-0 rounded-[3px] bg-fg"
                        style={{ left: `${l}%`, width: `${r - l}%`, minWidth: 2, originX: centered ? 0.5 : 0, opacity: selected === i || lit ? 1 : 0.86 }}
                        initial={false}
                        animate={{ scaleX: shown ? 1 : 0 }}
                        transition={reduce ? { duration: 0 } : { duration: 0.3, ease: ease.out, delay: delay(i) }}
                      />
                    </span>
                    {!stacked && (
                      <span aria-hidden className="flex shrink-0 items-baseline justify-end gap-2 pl-3 tabular">
                        <span className="text-right text-[12.5px] font-medium text-fg" style={{ minWidth: countW }}>
                          {fmt(s.value)}
                        </span>
                        <span className="w-[38px] text-right text-[11.5px] text-fg-3">{pf.format(s.share)}</span>
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {n > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Stage</th>
              <th scope="col">Count</th>
              <th scope="col">Share of {steps[0].label}</th>
              <th scope="col">Step conversion</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={`${s.index}-${s.label}`}>
                <th scope="row">{s.label}</th>
                <td>{fmt(s.value)}</td>
                <td>{pf.format(s.share)}</td>
                <td>{s.conversion == null ? "" : `${pf.format(s.conversion)}${s.largestDrop ? ", largest drop" : ""}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
