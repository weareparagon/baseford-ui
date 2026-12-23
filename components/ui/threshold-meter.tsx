"use client";
import { Meter } from "@base-ui/react/meter";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/motion";
import NumberFlow from "@/lib/number";

export type ThresholdBand = "low-low" | "low" | "normal" | "high" | "high-high";
export type ThresholdLimits = { lowLow?: number; low?: number; high?: number; highHigh?: number };
type Level = "normal" | "caution" | "fault" | "unknown";

export const bandLabels: Record<ThresholdBand, string> = {
  "low-low": "Low-low",
  low: "Low",
  normal: "Normal",
  high: "High",
  "high-high": "High-high",
};

/** Which band a value sits in. A value exactly on a limit has crossed it. */
export function getBand(value: number, { lowLow, low, high, highHigh }: ThresholdLimits): ThresholdBand {
  if (lowLow != null && value <= lowLow) return "low-low";
  if (highHigh != null && value >= highHigh) return "high-high";
  if (low != null && value <= low) return "low";
  if (high != null && value >= high) return "high";
  return "normal";
}

const levelOf = (band: ThresholdBand | null): Level =>
  band == null ? "unknown" : band === "normal" ? "normal" : band === "low" || band === "high" ? "caution" : "fault";
const tones: Record<Level, string> = { normal: "text-success", caution: "text-warning", fault: "text-danger", unknown: "text-fg-4" };
const washes: Record<Level, string> = { normal: "var(--success-soft)", caution: "var(--warning-soft)", fault: "var(--danger-soft)", unknown: "transparent" };

export type ThresholdMeterProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What is measured: "No. 2 hydraulic system". Always the accessible name; drawn in md. */
  label: string;
  /** The reading. null while there is no data. */
  value: number | null;
  /** The ends of the scale. */
  min: number;
  max: number;
  /** Operating limits. Any may be left out. */
  limits: ThresholdLimits;
  unit?: string;
  /** Fixed fraction digits for the reading and tick labels. */
  decimals?: number;
  /** Where the controller is trying to hold the value. */
  setpoint?: number;
  /** Lowest and highest reading seen over the period, drawn as a whisker. */
  seen?: { min: number; max: number };
  orientation?: "horizontal" | "vertical";
  /** md has a header and tick labels. sm is one row for tables: track, reading, status mark. Horizontal only. */
  size?: "sm" | "md";
  /** Tick labels at each limit (md). */
  ticks?: boolean;
  /** Track length in px when vertical. */
  length?: number;
  /** Override the status words, e.g. { "high-high": "Trip" }. */
  labels?: Partial<Record<ThresholdBand, string>>;
  locale?: string;
};

export function ThresholdMeter({
  label,
  value,
  min,
  max,
  limits,
  unit,
  decimals = 0,
  setpoint,
  seen,
  orientation = "horizontal",
  size = "md",
  ticks = true,
  length = 168,
  labels,
  locale = "en-US",
  className,
  ...rest
}: ThresholdMeterProps) {
  const reduce = useReducedMotion();
  const vertical = orientation === "vertical";
  const compact = size === "sm" && !vertical;
  const words = { ...bandLabels, ...labels };
  const known = value != null && Number.isFinite(value);
  const band = known ? getBand(value, limits) : null;
  const level = levelOf(band);
  const word = band ? words[band] : "No data";

  const span = max - min || 1;
  const pct = (n: number) => Math.min(100, Math.max(0, ((n - min) / span) * 100));
  const at = (n: number): React.CSSProperties => (vertical ? { bottom: `${pct(n)}%` } : { left: `${pct(n)}%` });
  const between = (a: number, b: number): React.CSSProperties => {
    const [from, to] = [pct(Math.min(a, b)), pct(Math.max(a, b))];
    return vertical ? { bottom: `${from}%`, height: `${to - from}%` } : { left: `${from}%`, width: `${to - from}%` };
  };

  const fmt = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const { lowLow, low, high, highHigh } = limits;
  const limitText = [
    lowLow != null && `low-low ${fmt.format(lowLow)}`,
    low != null && `low ${fmt.format(low)}`,
    high != null && `high ${fmt.format(high)}`,
    highHigh != null && `high-high ${fmt.format(highHigh)}`,
  ].filter(Boolean);
  const valueText = known
    ? `${fmt.format(value)}${unit ? ` ${unit}` : ""}, ${word.toLowerCase()}` +
      (setpoint != null ? `, setpoint ${fmt.format(setpoint)}` : "") +
      (limitText.length ? `. Limits: ${limitText.join(", ")}.` : "")
    : "No data";

  // The status washes once when the reading crosses into another band, then rests.
  const chip = useRef<HTMLSpanElement>(null);
  const prevBand = useRef(band);
  useEffect(() => {
    if (prevBand.current === band) return;
    prevBand.current = band;
    const anim = chip.current?.animate([{ backgroundColor: washes[level] }, { backgroundColor: washes[level], offset: 0.5 }, { backgroundColor: "transparent" }], {
      duration: 1400,
      easing: "ease-out",
    });
    return () => anim?.cancel();
  }, [band, level]);

  const zones: { from: number; to: number; level: "caution" | "fault" }[] = [];
  if (lowLow != null) zones.push({ from: min, to: lowLow, level: "fault" });
  if (low != null) zones.push({ from: lowLow ?? min, to: low, level: "caution" });
  if (high != null) zones.push({ from: high, to: highHigh ?? max, level: "caution" });
  if (highHigh != null) zones.push({ from: highHigh, to: max, level: "fault" });
  const marks = [lowLow, low, high, highHigh].filter((n): n is number => n != null);

  const status = (
    <span
      ref={chip}
      data-level={level}
      className={cn("-mx-1 inline-flex shrink-0 items-center gap-1.5 rounded-sm px-1 py-0.5 text-[12px] leading-none transition-colors duration-150", tones[level])}
    >
      <Shape level={level} />
      {compact ? (
        <span className="sr-only">{word}</span>
      ) : (
        // Every word shares one cell, so the header never shifts as bands change.
        <span className="inline-grid">
          {[...Object.values(words), "No data"].map((w) => (
            <span key={w} aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap">
              {w}
            </span>
          ))}
          <span className="col-start-1 row-start-1 whitespace-nowrap">{word}</span>
        </span>
      )}
    </span>
  );

  const reading = (
    <span className={cn("flex shrink-0 items-baseline gap-1 whitespace-nowrap font-mono tabular", compact ? "text-[12px]" : "text-[13px]")}>
      {/* As wide as the widest reading on the scale, so a column of meters keeps its tracks aligned. */}
      <span className={cn("text-right font-medium", known ? "text-fg" : "text-fg-4")} style={vertical ? undefined : { minWidth: `${Math.max(fmt.format(min).length, fmt.format(max).length)}ch` }}>
        {known ? <NumberFlow value={value} locales={locale} format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }} /> : "––"}
      </span>
      {unit && <span className="text-[11px] text-fg-3">{unit}</span>}
    </span>
  );

  const scale = (
    <div className={cn("relative shrink-0", vertical ? "w-6" : compact ? "h-4 min-w-16 flex-1" : "h-6 w-full")} style={vertical ? { height: length } : undefined}>
      {/* Track: the normal range is plain ink; caution is hatched, the outer limits are solid. */}
      <div
        className={cn(
          "absolute overflow-hidden rounded-xs bg-fg/[0.12]",
          vertical ? "inset-y-0 left-1/2 w-1.5 -translate-x-1/2" : "inset-x-0 top-1/2 h-1.5 -translate-y-1/2",
        )}
      >
        {zones.map((z) => (
          <span
            key={`${z.from}-${z.to}`}
            className={cn(
              "absolute",
              vertical ? "inset-x-0" : "inset-y-0",
              z.level === "fault"
                ? "bg-danger/80"
                : "bg-[repeating-linear-gradient(-45deg,var(--warning)_0_1.5px,transparent_1.5px_3.5px)] opacity-80",
            )}
            style={between(z.from, z.to)}
          />
        ))}
      </div>
      {marks.map((n) => (
        <span
          key={n}
          className={cn("absolute bg-fg-4", vertical ? "left-1/2 h-px w-2.5 -translate-x-1/2 translate-y-1/2" : "top-1/2 h-2.5 w-px -translate-x-1/2 -translate-y-1/2")}
          style={at(n)}
        />
      ))}
      {seen && !compact && (
        <span
          className={cn(
            "absolute bg-fg-3 transition-[left,width,bottom,height] duration-150 ease-out motion-reduce:transition-none",
            vertical
              ? "left-0.5 w-px before:absolute before:left-0 before:top-0 before:h-px before:w-1 before:bg-fg-3 after:absolute after:bottom-0 after:left-0 after:h-px after:w-1 after:bg-fg-3"
              : "top-0.5 h-px before:absolute before:left-0 before:top-0 before:h-1 before:w-px before:bg-fg-3 after:absolute after:right-0 after:top-0 after:h-1 after:w-px after:bg-fg-3",
          )}
          style={between(seen.min, seen.max)}
        />
      )}
      {setpoint != null && !compact && (
        <span className={cn("absolute text-fg-2", vertical ? "right-0 translate-y-1/2" : "bottom-0 -translate-x-1/2")} style={at(setpoint)}>
          <svg width="7" height="7" viewBox="0 0 7 7" className={cn("block", vertical && "-rotate-90")}>
            <path d="M3.5 1 6.5 6h-6Z" fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
          </svg>
        </span>
      )}
      {known && (
        // A full-size layer slid by a percentage of itself, so the marker moves on transform alone.
        <motion.div
          className="pointer-events-none absolute inset-0"
          initial={false}
          animate={vertical ? { y: `${-pct(value)}%` } : { x: `${pct(value)}%` }}
          transition={reduce ? { duration: 0 } : spring.snappy}
        >
          <span
            className={cn(
              "absolute rounded-xs bg-fg shadow-[0_0_0_1.5px_var(--meter-cutout,var(--raised))]",
              vertical ? "bottom-0 left-1/2 h-[3px] w-3.5 -translate-x-1/2 translate-y-1/2" : "left-0 top-1/2 w-[3px] -translate-x-1/2 -translate-y-1/2",
              !vertical && (compact ? "h-3" : "h-3.5"),
            )}
          />
        </motion.div>
      )}
    </div>
  );

  const tick = (n: number, caption?: string) => {
    const p = pct(n);
    return (
      <span
        key={`${caption}-${n}`}
        className={cn(
          "absolute whitespace-nowrap",
          vertical ? "translate-y-1/2" : p < 8 ? "" : p > 92 ? "-translate-x-full" : "-translate-x-1/2",
        )}
        style={at(n)}
      >
        {caption && <span className="text-fg-4">{caption} </span>}
        {fmt.format(n)}
      </span>
    );
  };
  const showTicks = ticks && !compact;
  // Scale ends give way when a limit label would sit on top of them.
  const showMin = low == null || pct(low) > 16;
  const showMax = high == null || pct(high) < 84;
  const tickRow = "relative font-mono text-[10px] leading-3 text-fg-3 tabular";
  const outer = showTicks && (lowLow != null || highHigh != null) && (
    <div aria-hidden className={cn(tickRow, vertical ? "w-14 text-right [&>span]:right-0" : "h-3 w-full")} style={vertical ? { height: length } : undefined}>
      {lowLow != null && tick(lowLow, "LL")}
      {highHigh != null && tick(highHigh, "HH")}
    </div>
  );
  const inner = showTicks && (
    <div aria-hidden className={cn(tickRow, vertical ? "w-14 [&>span]:left-0" : "h-3 w-full")} style={vertical ? { height: length } : undefined}>
      {showMin && <span className={cn("absolute text-fg-4", vertical ? "bottom-0 left-0 translate-y-1/2" : "left-0")}>{fmt.format(min)}</span>}
      {low != null && tick(low, "L")}
      {high != null && tick(high, "H")}
      {showMax && <span className={cn("absolute text-fg-4", vertical ? "left-0 top-0 -translate-y-1/2" : "right-0")}>{fmt.format(max)}</span>}
    </div>
  );

  const root = {
    value: known ? Math.min(max, Math.max(min, value)) : min,
    min,
    max,
    "aria-label": label,
    "aria-valuetext": valueText,
    "data-slot": "threshold-meter",
    "data-band": band ?? "unknown",
    "data-level": level,
    "data-orientation": orientation,
    "data-size": size,
  };

  if (compact)
    return (
      <Meter.Root {...root} className={cn("flex w-full min-w-0 items-center gap-2.5", className)} {...rest}>
        {scale}
        {reading}
        {status}
      </Meter.Root>
    );

  if (vertical)
    return (
      <Meter.Root {...root} className={cn("inline-flex min-w-0 flex-col gap-3", className)} {...rest}>
        <span aria-hidden className="max-w-44 truncate text-[13px] font-medium tracking-[-0.01em] text-fg">
          {label}
        </span>
        <div className="flex items-stretch gap-1.5 py-1.5">
          {outer}
          {scale}
          {inner}
        </div>
        <div className="flex flex-col items-start gap-1.5">
          {reading}
          {status}
        </div>
      </Meter.Root>
    );

  return (
    <Meter.Root {...root} className={cn("flex w-full min-w-0 flex-col gap-2", className)} {...rest}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <span aria-hidden className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[-0.01em] text-fg">
          {label}
        </span>
        {status}
        {reading}
      </div>
      <div className="flex flex-col gap-0.5">
        {outer}
        {scale}
        {inner}
      </div>
    </Meter.Root>
  );
}

// One shape per level, so the status never rests on color: circle normal, triangle caution, square fault, ring for no data.
function Shape({ level }: { level: Level }) {
  return (
    <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" className="shrink-0">
      {level === "normal" && <circle cx="5" cy="5" r="4" fill="currentColor" />}
      {level === "caution" && <path d="M5 1 9.4 8.8H.6Z" fill="currentColor" />}
      {level === "fault" && <rect x="1.2" y="1.2" width="7.6" height="7.6" rx="0.8" fill="currentColor" />}
      {level === "unknown" && <circle cx="5" cy="5" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.4" />}
    </svg>
  );
}
