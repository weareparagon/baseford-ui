"use client";
import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/motion";
import NumberFlow from "@/lib/number";
import { useControllableState } from "@/lib/use-controllable-state";

export type SegmentTone = "neutral" | "success" | "warning" | "danger" | "info";
export type SegmentPattern = "solid" | "hatch" | "dots" | "hollow";

export type Segment = {
  /** Stable key. Defaults to the label. */
  id?: string;
  label: string;
  value: number;
  /** Only when the segment means good or bad. Neutral segments step down the ink ramp instead. */
  tone?: SegmentTone;
  /** How the segment is filled. Defaults by position, so neighbours never differ by ink alone. */
  pattern?: SegmentPattern;
};

export type SegmentTarget = {
  /** Share of the total the leading segments should reach, 0 to 100. */
  value: number;
  /** The word before the number: "Goal", "Par", "Minimum". */
  label?: string;
  /** How many leading segments count toward it. */
  through?: number;
};

const patternCycle: SegmentPattern[] = ["solid", "hatch", "dots", "hollow"];
const inkCycle = ["text-fg", "text-fg-2", "text-fg-3", "text-fg-3"];
const toneInk: Record<Exclude<SegmentTone, "neutral">, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
};
const fills: Record<SegmentPattern, string> = {
  solid: "bg-current",
  hatch: "bg-[repeating-linear-gradient(-45deg,currentColor_0_1.5px,transparent_1.5px_4px)] shadow-[inset_0_0_0_1px_currentColor]",
  dots: "bg-[radial-gradient(currentColor_1px,transparent_1.25px)] bg-size-[4px_4px] shadow-[inset_0_0_0_1px_currentColor]",
  hollow: "shadow-[inset_0_0_0_1px_currentColor]",
};

/** Shares, the rounded percentages and the sentence a screen reader hears. */
export function getSegments(segments: Segment[], { total, target, unit }: { total?: number; target?: SegmentTarget; unit?: string } = {}) {
  const sum = segments.reduce((n, s) => n + Math.max(0, s.value), 0);
  const whole = Math.max(total ?? sum, sum);
  const rows = segments.map((s, i) => {
    const value = Math.max(0, s.value);
    return {
      ...s,
      id: s.id ?? s.label,
      value,
      share: whole > 0 ? value / whole : 0,
      percent: whole > 0 ? Math.round((value / whole) * 100) : 0,
      tone: s.tone ?? "neutral",
      pattern: s.pattern ?? patternCycle[i % patternCycle.length],
      ink: s.tone && s.tone !== "neutral" ? toneInk[s.tone] : inkCycle[i % inkCycle.length],
    };
  });
  const through = Math.max(1, target?.through ?? 1);
  const reached = rows.slice(0, through).reduce((n, r) => n + r.share, 0) * 100;
  const gap = target ? Math.round(reached - target.value) : 0;
  const summary =
    rows.map((r) => `${r.label} ${r.value} (${r.percent}%)`).join(", ") +
    `. Total ${whole}${unit ? ` ${unit}` : ""}.` +
    (target ? ` ${target.label ?? "Target"} ${target.value}%, ${gap >= 0 ? "met" : `${Math.abs(gap)} points short`}.` : "");
  return { rows, total: whole, reached, gap, summary };
}

export type SegmentBarProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> & {
  /** What the bar measures: "Fleet readiness", "NSN 2915-01-447 stock". */
  label: string;
  /** Drawn in order. */
  segments: Segment[];
  /** The whole, when it is more than the sum. The remainder is drawn as empty track. */
  total?: number;
  /** Noun after the total: "aircraft", "each". */
  unit?: string;
  /** A marker on the bar the leading segments should reach. */
  target?: SegmentTarget;
  /** Show the legend. Without it, the same table is kept for screen readers only. */
  legend?: boolean;
  size?: "sm" | "md";
  /** The pinned segment id, or null. Pressing a legend row pins it so the pair stays lit without hover. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
};

export function SegmentBar({
  label,
  segments,
  total: totalProp,
  unit,
  target,
  legend = true,
  size = "md",
  value,
  defaultValue = null,
  onValueChange,
  className,
  ...rest
}: SegmentBarProps) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const [pinned, setPinned] = useControllableState<string | null>({ value, defaultValue, onChange: onValueChange });
  const [hot, setHot] = useState<string | null>(null);
  const { rows, total, gap, summary } = getSegments(segments, { total: totalProp, target, unit });
  const lit = hot ?? pinned;
  const filled = rows.reduce((n, r) => n + r.share, 0);
  const flow = reduce ? { duration: 0 } : spring.soft;
  const md = size === "md";

  return (
    <div
      data-slot="segment-bar"
      data-size={size}
      className={cn("flex w-full min-w-0 flex-col", md ? "gap-2.5" : "gap-1.5", className)}
      {...rest}
    >
      {/* The label never gives way to the figures: in a narrow panel they wrap under it instead. */}
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span id={titleId} className={cn("max-w-full shrink-0 truncate text-fg", md ? "text-[13px] font-medium tracking-[-0.01em]" : "text-[12px]")}>
          {label}
        </span>
        <span aria-hidden className={cn("flex shrink-0 items-baseline gap-2 whitespace-nowrap", md ? "text-[12.5px]" : "text-[11.5px]")}>
          {target && (
            <span className={cn("font-mono text-[11px]", gap >= 0 ? "text-fg-3" : "text-warning")}>
              {target.label ?? "Target"} {target.value}% · {gap >= 0 ? "met" : `${Math.abs(gap)} pts short`}
            </span>
          )}
          <span className="tabular text-fg-3">
            <NumberFlow value={total} className="font-medium text-fg" />
            {unit ? ` ${unit}` : ""}
          </span>
        </span>
      </div>

      <div className={cn("relative", target && md && "mt-1")}>
        <div
          role="img"
          aria-label={`${label}: ${summary}`}
          className={cn("flex w-full overflow-hidden rounded-xs bg-fg/[0.06]", md ? "h-2.5" : "h-1.5")}
          onPointerLeave={() => setHot(null)}
        >
          {rows.map((r, i) => (
            <motion.span
              key={r.id}
              data-lit={lit === r.id || undefined}
              data-dim={(lit != null && lit !== r.id) || undefined}
              onPointerEnter={() => setHot(r.id)}
              initial={false}
              animate={{ flexGrow: r.value }}
              transition={flow}
              className={cn(
                "h-full basis-0 transition-opacity duration-100 data-dim:opacity-30",
                r.ink,
                fills[r.pattern],
                // A sliver of a segment is still a fact: it never shrinks below 3px. The 1px seam is the track showing through.
                r.value > 0 && "min-w-[3px]",
                r.value > 0 && i > 0 && "ml-px",
              )}
            />
          ))}
          {filled < 1 && total > 0 && (
            <motion.span initial={false} animate={{ flexGrow: total * (1 - filled) }} transition={flow} className="h-full basis-0" />
          )}
        </div>
        {target && (
          <span
            aria-hidden
            className={cn("pointer-events-none absolute w-px -translate-x-1/2 bg-fg", md ? "-inset-y-1" : "-inset-y-0.5")}
            style={{ left: `${Math.min(100, Math.max(0, target.value))}%` }}
          >
            <span className="absolute left-1/2 top-0 size-[5px] -translate-x-1/2 -translate-y-1/2 rotate-45 bg-fg" />
          </span>
        )}
      </div>

      {/* One table: the visible legend, or the same rows for screen readers when the legend is off. */}
      <div role="table" aria-labelledby={titleId} className={legend ? "flex flex-col" : "sr-only"} onPointerLeave={() => setHot(null)}>
        <div role="row" className="sr-only">
          <span role="columnheader">Segment</span>
          <span role="columnheader">Count</span>
          <span role="columnheader">Share</span>
        </div>
        {rows.map((r) => (
          <div
            key={r.id}
            role="row"
            data-lit={lit === r.id || undefined}
            data-dim={(lit != null && lit !== r.id) || undefined}
            data-pinned={pinned === r.id || undefined}
            onPointerEnter={() => setHot(r.id)}
            className={cn(
              "group/row relative flex items-center gap-2 rounded-md px-1.5 transition-[background-color,opacity] duration-100",
              "data-dim:opacity-50 data-lit:bg-hover data-pinned:bg-hover",
              md ? "h-7 text-[12.5px] pointer-coarse:h-9" : "h-6 text-[12px] pointer-coarse:h-9",
            )}
          >
            <span aria-hidden className={cn("h-2.5 w-3.5 shrink-0 rounded-xs", r.ink, fills[r.pattern])} />
            <span role="rowheader" className="min-w-0 flex-1 truncate text-left text-fg-2 group-data-lit/row:text-fg">
              {legend ? (
                <button
                  type="button"
                  aria-pressed={pinned === r.id}
                  onClick={() => setPinned(pinned === r.id ? null : r.id)}
                  onFocus={() => setHot(r.id)}
                  onBlur={() => setHot(null)}
                  // The button stretches over its row, so the whole row is the target.
                  className="max-w-full truncate rounded-md text-left outline-none after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:after:outline-solid focus-visible:after:outline-1 focus-visible:after:outline-fg-3"
                >
                  {r.label}
                </button>
              ) : (
                r.label
              )}
            </span>
            <span role="cell" className="shrink-0 font-mono tabular text-fg">
              <NumberFlow value={r.value} />
            </span>
            <span role="cell" className="w-[4ch] shrink-0 text-right font-mono tabular text-fg-3">
              <NumberFlow value={r.percent} suffix="%" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
