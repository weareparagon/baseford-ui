"use client";
import { Meter } from "@base-ui/react/meter";
import NumberFlow, { type Format } from "@/lib/number";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useMemo, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Alert, CircleCheck, Warning } from "@/lib/icons";
import { spring } from "@/lib/motion";

const noop = () => () => {};
function useLocale(locale?: string) {
  const detected = useSyncExternalStore(noop, () => Intl.NumberFormat().resolvedOptions().locale, () => "en-US");
  return locale ?? detected;
}

export type GaugeTone = "normal" | "caution" | "danger";

export type GaugeBand = {
  /** Where this band ends. It starts where the one before it ended; the last band runs to max. */
  to?: number;
  tone: GaugeTone;
  /** The word for this band in the status line. Defaults to Normal, Caution or Danger. */
  label?: string;
};

export type GaugeStatus = {
  tone: GaugeTone;
  label: string;
  /** Which side of the normal range the reading is on, and the limit it crossed. null inside the normal range. */
  direction: "above" | "below" | null;
  limit: number | null;
};

const words: Record<GaugeTone, string> = { normal: "Normal", caution: "Caution", danger: "Danger" };

/** Which band a reading falls in, and which limit it crossed to get there. */
export function getGaugeStatus(value: number, bands: GaugeBand[] | undefined, min: number, max: number): GaugeStatus {
  if (!bands?.length) return { tone: "normal", label: words.normal, direction: null, limit: null };
  const v = Math.min(max, Math.max(min, value));
  let i = bands.findIndex((b) => v <= (b.to ?? max));
  if (i < 0) i = bands.length - 1;
  const band = bands[i];
  const label = band.label ?? words[band.tone];
  if (band.tone === "normal") return { tone: "normal", label, direction: null, limit: null };
  const from = i > 0 ? (bands[i - 1].to ?? max) : min;
  const normal = bands.findIndex((b) => b.tone === "normal");
  // Past the normal range it is "above" the limit it crossed; short of it, "below".
  if (normal > i) return { tone: band.tone, label, direction: "below", limit: band.to ?? max };
  return { tone: band.tone, label, direction: i > 0 ? "above" : null, limit: i > 0 ? from : null };
}

const sizes = {
  sm: { d: 92, track: 6, pad: 4, padX: 4, value: "text-[14px]", unit: "text-[10.5px]", valueH: 18, ticks: false },
  md: { d: 148, track: 8, pad: 16, padX: 32, value: "text-[22px]", unit: "text-[11.5px]", valueH: 26, ticks: true },
  lg: { d: 196, track: 10, pad: 16, padX: 34, value: "text-[28px]", unit: "text-[12.5px]", valueH: 32, ticks: true },
} as const;

const toneText: Record<GaugeTone, string> = { normal: "text-fg", caution: "text-warning", danger: "text-danger" };
const bandStroke: Record<GaugeTone, string> = { normal: "stroke-fg/25", caution: "stroke-warning", danger: "stroke-danger" };
// Bands also step up in weight, so the ring reads without color.
const bandWeight: Record<GaugeTone, number> = { normal: 2, caution: 3, danger: 4.5 };

export type GaugeProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The reading. null shows a dash and "No reading": a sensor that is offline, not a zero. */
  value: number | null;
  min?: number;
  max?: number;
  /** What is being measured: "System A pressure". */
  label: string;
  /** Short unit after the number: "psi", "°C", "%". */
  unit?: string;
  /** Threshold bands along the arc, in ascending order. */
  bands?: GaugeBand[];
  /** The arc's sweep in degrees. */
  sweep?: 240 | 180;
  /** fill draws the reading as an arc from min; needle points at it, for readings that sit inside a range. */
  variant?: "fill" | "needle";
  size?: "sm" | "md" | "lg";
  /** Intl options for the number, e.g. { maximumFractionDigits: 1 }. */
  format?: Format;
  locale?: string;
  /** The line under the gauge that names the band in words. */
  status?: boolean;
  loading?: boolean;
  /** Sweep from min to the reading on mount, and spring to each new reading. */
  animated?: boolean;
};

export function Gauge({
  value,
  min = 0,
  max = 100,
  label,
  unit,
  bands,
  sweep = 240,
  variant = "fill",
  size = "md",
  format,
  locale: localeProp,
  status: showStatus = true,
  loading = false,
  animated = true,
  className,
  ...rest
}: GaugeProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const descId = useId();
  const s = sizes[size];
  const needle = variant === "needle";
  const has = value != null && Number.isFinite(value) && !loading;
  const span = max - min || 1;
  const frac = has ? Math.min(1, Math.max(0, ((value as number) - min) / span)) : 0;

  // Static geometry, shared by every gauge of the same size, sweep and bands.
  const g = useMemo(() => {
    const w = s.d + s.padX * 2;
    const ro = s.d / 2;
    const cx = w / 2;
    const cy = s.pad + ro;
    const a0 = -sweep / 2;
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const pt = (r: number, deg: number) => ({ x: cx + r * Math.sin(rad(deg)), y: cy - r * Math.cos(rad(deg)) });
    const arc = (r: number, d0: number, d1: number) => {
      const p0 = pt(r, d0);
      const p1 = pt(r, d1);
      return `M${p0.x.toFixed(2)} ${p0.y.toFixed(2)}A${r} ${r} 0 ${d1 - d0 > 180 ? 1 : 0} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
    };
    const deg = (v: number) => a0 + Math.min(1, Math.max(0, (v - min) / (max - min || 1))) * sweep;
    const rBand = ro - 2.25;
    const rTrack = ro - 4.5 - 3 - s.track / 2;
    const ring = (bands ?? []).map((b, i, all) => {
      const from = i > 0 ? (all[i - 1].to ?? max) : min;
      const to = b.to ?? max;
      return { tone: b.tone, d: arc(rBand, deg(from) + (i > 0 ? 0.9 : 0), deg(to) - (i < all.length - 1 ? 0.9 : 0)), at: i < all.length - 1 ? to : null };
    });
    const arcBottom = sweep === 240 ? cy + ro * 0.5 : cy;
    const below = needle ? (sweep === 180 ? s.valueH + 12 : Math.max(0, 10 + s.valueH - ro * 0.5)) : 0;
    return { w, h: arcBottom + Math.max(s.ticks ? 18 : 4, below + 2), ro, cx, cy, a0, pt, deg, rBand, rTrack, ring, track: arc(rTrack, a0, a0 + sweep), length: rad(sweep) * rTrack };
  }, [s, sweep, bands, min, max, needle]);

  // One motion value carries the reading; the arc and the needle both read it, so a new value costs no render per frame.
  const pos = useMotionValue(animated ? 0 : frac);
  useEffect(() => {
    if (reduce || !animated) pos.jump(frac);
    else {
      const controls = animate(pos, frac, spring.soft);
      return () => controls.stop();
    }
  }, [frac, reduce, animated, pos]);
  const dash = useTransform(pos, (p) => `${(p * g.length).toFixed(2)} ${(g.length * 2).toFixed(2)}`);
  const reach = g.rTrack + s.track / 2;
  const tipX = useTransform(pos, (p) => g.pt(reach, g.a0 + p * sweep).x);
  const tipY = useTransform(pos, (p) => g.pt(reach, g.a0 + p * sweep).y);

  const nf = useMemo(() => new Intl.NumberFormat(locale, format), [locale, format]);
  const withUnit = (v: number) => (unit ? `${nf.format(v)}${unit === "%" ? "" : " "}${unit}` : nf.format(v));
  const st = has ? getGaugeStatus(value as number, bands, min, max) : null;
  const statusText = !st ? (loading ? "Loading" : "No reading") : st.direction && st.limit != null ? `${st.label}: ${st.direction} ${withUnit(st.limit)}` : st.label;
  const tone = st?.tone ?? "normal";
  const Icon = tone === "danger" ? Alert : tone === "caution" ? Warning : CircleCheck;

  const ranges = (bands ?? []).map((b, i, all) => `${b.label ?? words[b.tone]} ${nf.format(i > 0 ? (all[i - 1].to ?? max) : min)} to ${withUnit(b.to ?? max)}`);

  return (
    <Meter.Root
      value={has ? Math.min(max, Math.max(min, value as number)) : min}
      min={min}
      max={max}
      aria-valuetext={has ? `${withUnit(value as number)}, ${statusText}` : statusText}
      aria-describedby={ranges.length ? descId : undefined}
      aria-busy={loading || undefined}
      data-slot="gauge"
      data-state={loading ? "loading" : !has ? "empty" : tone}
      data-size={size}
      data-variant={variant}
      className={cn("inline-flex max-w-full select-none flex-col items-center text-fg", className)}
      style={{ minWidth: g.w }}
      {...rest}
    >
      <div className="relative" style={{ width: g.w, height: g.h }}>
        <svg width={g.w} height={g.h} aria-hidden className="block overflow-visible">
          {g.ring.map((b, i) => (
            <path key={i} d={b.d} fill="none" strokeWidth={bandWeight[b.tone]} className={bandStroke[b.tone]} />
          ))}
          <path d={g.track} fill="none" strokeWidth={s.track} className={cn(needle ? "stroke-fg/[0.05]" : "stroke-fg/[0.09]", loading && "motion-safe:animate-pulse-soft")} />

          {/* Ticks cut across the ring at each threshold; md and lg print their values outside it. */}
          {g.ring.map((b, i) => {
            if (b.at == null) return null;
            const a = g.deg(b.at);
            const p0 = g.pt(g.ro - 5.5, a);
            const p1 = g.pt(g.ro + 2.5, a);
            const t = g.pt(g.ro + 9, a);
            const sin = Math.sin((a * Math.PI) / 180);
            return (
              <g key={i}>
                <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} className="stroke-fg-3" strokeWidth={1} />
                {s.ticks && (
                  <text x={t.x} y={t.y} textAnchor={sin > 0.25 ? "start" : sin < -0.25 ? "end" : "middle"} dominantBaseline={Math.abs(sin) > 0.25 ? "central" : "auto"} className="fill-fg-3 text-[10px] tabular">
                    {nf.format(b.at)}
                  </text>
                )}
              </g>
            );
          })}
          {s.ticks &&
            [min, max].map((v, i) => {
              const p = g.pt(g.ro - 3, g.a0 + i * sweep);
              return (
                <text key={i} x={p.x} y={p.y + 14} textAnchor="middle" className="fill-fg-4 text-[10px] tabular">
                  {nf.format(v)}
                </text>
              );
            })}

          {has && !needle && (
            <motion.path d={g.track} fill="none" stroke="currentColor" strokeWidth={s.track} strokeDasharray={dash} className={cn("transition-colors duration-200", toneText[tone])} />
          )}
          {has && needle && (
            <g className="text-fg">
              <motion.line x1={g.cx} y1={g.cy} x2={tipX} y2={tipY} stroke="currentColor" strokeWidth={size === "sm" ? 1.5 : 2} strokeLinecap="round" />
              <circle cx={g.cx} cy={g.cy} r={size === "sm" ? 2.5 : 3.5} fill="currentColor" className="stroke-raised" strokeWidth={1.5} />
            </g>
          )}
        </svg>

        {/* The number sits in the bowl of the arc, or under the hub when there is a needle. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 flex items-baseline justify-center gap-1 whitespace-nowrap leading-none"
          style={needle ? { top: g.cy + (sweep === 180 ? 10 : 9) } : sweep === 180 ? { bottom: g.h - g.cy } : { top: g.cy - s.valueH / 2 + 1 }}
        >
          {loading ? (
            <span className="rounded bg-fg/[0.07] motion-safe:animate-pulse-soft" style={{ width: s.d * 0.3, height: s.valueH - 6 }} />
          ) : has ? (
            <>
              <NumberFlow value={value as number} locales={locale} format={format} animated={!reduce} className={cn("font-medium tracking-[-0.02em] text-fg", s.value)} />
              {unit && <span className={cn("text-fg-3", s.unit)}>{unit}</span>}
            </>
          ) : (
            <span className={cn("font-medium text-fg-4", s.value)}>–</span>
          )}
        </div>
      </div>

      <Meter.Label className={cn("max-w-full truncate text-center text-fg-2", size === "sm" ? "text-[11.5px]" : "mt-0.5 text-[12.5px]")}>{label}</Meter.Label>
      {showStatus && (
        <span
          aria-hidden
          className={cn(
            "flex max-w-full items-center justify-center gap-1 whitespace-nowrap transition-colors duration-200",
            size === "sm" ? "mt-0.5 min-h-4 text-[11px] leading-[13px]" : "mt-1 min-h-[18px] text-[11.5px] leading-[14px]",
            !st || tone === "normal" ? "text-fg-3" : toneText[tone],
          )}
        >
          {st && <Icon size={size === "sm" ? 12 : 13} className="shrink-0" />}
          <span className="min-w-0 truncate">{statusText}</span>
        </span>
      )}
      {ranges.length > 0 && (
        <span id={descId} className="sr-only">
          {ranges.join("; ")}
        </span>
      )}
    </Meter.Root>
  );
}
