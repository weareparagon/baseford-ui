"use client";
import { Meter } from "@base-ui/react/meter";
import { useState } from "react";
import { cn } from "@/lib/cn";
import NumberFlow from "@/lib/number";

export type LevelKind = "battery" | "signal" | "tank" | "bars";
export type LevelBand = "ok" | "low" | "critical";
/** A condition that overrides the plain reading. */
export type LevelCondition = "charging" | "charge-fault" | "no-signal" | "unknown";
type Size = "sm" | "md";

const kindLabels: Record<LevelKind, string> = { battery: "Battery", signal: "Signal", tank: "Fuel", bars: "Level" };
const conditionLabels: Record<LevelCondition, string> = {
  charging: "charging",
  "charge-fault": "charging fault",
  "no-signal": "no signal",
  unknown: "not reported",
};
const defaultSegments: Record<LevelKind, number | undefined> = { battery: undefined, signal: 4, tank: undefined, bars: 5 };

// The whole fill takes at most this long, however many segments there are.
const SWEEP = 150;
const STEP = 50;

/** Ratio, band and the sentence a screen reader hears, for when the reading drives something other than the drawing. */
export function getLevel({
  value,
  max = 100,
  low = 20,
  critical = 10,
  condition,
}: {
  value: number | null;
  max?: number;
  low?: number;
  critical?: number;
  condition?: LevelCondition;
}) {
  const known = value != null && Number.isFinite(value) && condition !== "unknown" && condition !== "no-signal";
  const ratio = known && max > 0 ? Math.min(1, Math.max(0, (value as number) / max)) : 0;
  const percent = Math.round(ratio * 100);
  const band: LevelBand = !known ? "ok" : percent <= critical ? "critical" : percent <= low ? "low" : "ok";
  const words = [
    known ? `${percent}%` : null,
    known && band !== "ok" ? band : null,
    condition ? conditionLabels[condition] : !known ? conditionLabels.unknown : null,
  ].filter(Boolean);
  return { ratio, percent, band, known, text: words.join(", ") };
}

export type LevelMeterProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What is drawn: a battery, ascending signal bars, a tank that fills from the bottom, or plain bars. */
  kind?: LevelKind;
  /** The reading, from 0 to max. null when the unit has not reported. */
  value: number | null;
  max?: number;
  /** Discrete steps. Signal and bars default to 4 and 5; battery and tank default to a continuous fill. */
  segments?: number;
  /** Percent at or below which it reads low, then critical. */
  low?: number;
  critical?: number;
  /** Overrides the plain reading: charging, a charging fault, no signal, or not reported. */
  condition?: LevelCondition;
  /** Show the percentage beside the drawing. */
  showValue?: boolean;
  /** The noun in the accessible name. Defaults by kind: Battery, Signal, Fuel, Level. */
  label?: string;
  size?: Size;
};

export function LevelMeter({
  kind = "battery",
  value,
  max = 100,
  segments: segmentsProp,
  low = 20,
  critical = 10,
  condition,
  showValue = false,
  label,
  size = "md",
  className,
  ...rest
}: LevelMeterProps) {
  const { ratio, percent, band, known, text } = getLevel({ value, max, low, critical, condition });
  const segments = segmentsProp ?? defaultSegments[kind];
  const lit = segments ? (known && ratio > 0 ? Math.max(1, Math.round(ratio * segments)) : 0) : 0;

  // Which way the last change went, so segments light upward and go dark downward in order.
  const [track, setTrack] = useState({ lit, rising: true });
  if (track.lit !== lit) setTrack({ lit, rising: lit > track.lit });

  const fault = condition === "charge-fault";
  const tone =
    fault || band === "critical" ? "text-danger" : band === "low" ? "text-warning" : known ? "text-fg" : "text-fg-4";
  const glyph: GlyphName | null = fault
    ? "bolt-off"
    : condition === "charging"
      ? "bolt"
      : condition === "no-signal"
        ? "cross"
        : !known
          ? "query"
          : band === "critical"
            ? "bang"
            : band === "low"
              ? "caret"
              : null;

  const name = label ?? kindLabels[kind];
  const state = condition ?? (known ? band : "unknown");
  const step = segments ? Math.min(STEP, SWEEP / segments) : 0;
  const delay = (i: number) => (segments ? (track.rising ? i : segments - 1 - i) * step : 0);
  const cell = (i: number, extra?: string, style?: React.CSSProperties) => (
    <span
      key={i}
      data-lit={i < lit || undefined}
      className={cn(
        "bg-current opacity-20 transition-opacity duration-75 ease-out data-lit:opacity-100 motion-reduce:transition-none",
        extra,
      )}
      style={{ transitionDelay: `${delay(i)}ms`, ...style }}
    />
  );
  // One fill that scales from its empty edge; the body clips it, so the corners stay true.
  const fill = (axis: "x" | "y") => (
    <span
      className={cn(
        "absolute inset-0 bg-current transition-transform duration-150 ease-out motion-reduce:transition-none",
        axis === "x" ? "origin-left" : "origin-bottom",
      )}
      style={{ transform: axis === "x" ? `scaleX(${ratio})` : `scaleY(${ratio})` }}
    />
  );

  const md = size === "md";
  let drawing: React.ReactNode;
  if (kind === "battery") {
    drawing = (
      <span className="flex items-center gap-px">
        <span
          className={cn(
            "relative flex overflow-hidden rounded-xs border border-current p-px",
            md ? "h-3 w-6" : "h-2.5 w-5",
            !known && "border-dashed",
          )}
        >
          {segments ? (
            <span className="flex flex-1 gap-px">{Array.from({ length: segments }, (_, i) => cell(i, "flex-1"))}</span>
          ) : (
            <span className="relative flex-1 overflow-hidden">{fill("x")}</span>
          )}
        </span>
        <span className={cn("w-0.5 rounded-r-xs bg-current", md ? "h-1.5" : "h-1")} />
      </span>
    );
  } else if (kind === "signal") {
    const n = segments ?? 4;
    drawing = (
      <span className={cn("flex items-end gap-px", md ? "h-3" : "h-2.5")}>
        {Array.from({ length: n }, (_, i) =>
          cell(i, md ? "w-[3px] rounded-xs" : "w-0.5 rounded-xs", { height: `${((i + 1) / n) * 100}%` }),
        )}
      </span>
    );
  } else if (kind === "tank") {
    drawing = (
      <span
        className={cn(
          "relative flex overflow-hidden rounded-xs border border-current p-px",
          md ? "h-4 w-2.5" : "h-3 w-2",
          !known && "border-dashed",
        )}
      >
        {segments ? (
          <span className="flex flex-1 flex-col-reverse gap-px">{Array.from({ length: segments }, (_, i) => cell(i, "flex-1"))}</span>
        ) : (
          <span className="relative flex-1 overflow-hidden">{fill("y")}</span>
        )}
      </span>
    );
  } else {
    const n = segments ?? 5;
    drawing = (
      <span className={cn("flex items-center gap-px", md ? "h-3" : "h-2.5")}>
        {Array.from({ length: n }, (_, i) => cell(i, md ? "h-full w-1 rounded-xs" : "h-full w-[3px] rounded-xs"))}
      </span>
    );
  }

  return (
    <Meter.Root
      value={known ? percent : 0}
      min={0}
      max={100}
      aria-label={name}
      aria-valuetext={text}
      data-slot="level-meter"
      data-kind={kind}
      data-state={state}
      data-band={band}
      data-size={size}
      className={cn("inline-flex shrink-0 items-center align-middle", md ? "gap-1.5" : "gap-1", className)}
      {...rest}
    >
      <span aria-hidden className={cn("inline-flex items-center transition-colors duration-150", md ? "gap-1" : "gap-0.5", tone)}>
        {drawing}
        {/* The glyph has a fixed slot, so a row of meters stays aligned whether or not one is warning. */}
        <span className={cn("grid shrink-0 place-items-center", md ? "size-3" : "size-2.5")}>
          {glyph && <Glyph name={glyph} size={md ? 12 : 10} />}
        </span>
      </span>
      {showValue && (
        <span
          aria-hidden
          className={cn(
            "text-right font-mono tabular transition-colors duration-150",
            md ? "min-w-[4ch] text-[12px]" : "min-w-[4ch] text-[11px]",
            !known ? "text-fg-4" : band === "ok" ? "text-fg-2" : tone,
          )}
        >
          {known ? <NumberFlow value={percent} suffix="%" /> : "––"}
        </span>
      )}
    </Meter.Root>
  );
}

type GlyphName = "bolt" | "bolt-off" | "cross" | "query" | "bang" | "caret";

// 12px marks that pair with the tone, so low, critical, charging and lost never rest on color alone.
function Glyph({ name, size }: { name: GlyphName; size: number }) {
  const common = { width: size, height: size, viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "bolt":
      return (
        <svg {...common}>
          <path d="M6.75 1.5 3 6.75h3L5.25 10.5 9 5.25H6L6.75 1.5Z" fill="currentColor" strokeWidth={0.8} />
        </svg>
      );
    case "bolt-off":
      return (
        <svg {...common}>
          <path d="M6.75 1.5 3 6.75h3L5.25 10.5 9 5.25H6L6.75 1.5Z" strokeWidth={1} />
          <path d="m2 2 8 8" />
        </svg>
      );
    case "cross":
      return (
        <svg {...common}>
          <path d="m3 3 6 6M9 3 3 9" />
        </svg>
      );
    case "query":
      return (
        <svg {...common}>
          <path d="M4.25 4.25a1.75 1.75 0 1 1 2.6 1.53c-.5.3-.85.7-.85 1.22" />
          <path d="M6 9.4v.1" />
        </svg>
      );
    case "bang":
      return (
        <svg {...common} strokeWidth={1.6}>
          <path d="M6 2.25v4.5M6 9.4v.1" />
        </svg>
      );
    case "caret":
      return (
        <svg {...common}>
          <path d="m3 4.5 3 3.25L9 4.5" />
        </svg>
      );
  }
}
