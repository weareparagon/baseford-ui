"use client";
import { Meter } from "@base-ui/react/meter";
import NumberFlow, { type Format } from "@/lib/number";
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ArrowDown, ArrowUp, Check } from "@/lib/icons";

const noop = () => () => {};
function useLocale(locale?: string) {
  const detected = useSyncExternalStore(noop, () => Intl.NumberFormat().resolvedOptions().locale, () => "en-US");
  return locale ?? detected;
}

export type BulletRange = {
  /** Where this qualitative range ends. It starts where the one before it ended. */
  to: number;
  /** What the range means: "Below floor", "Marginal", "On track". */
  label?: string;
};

type Shared = { min: number; max: number; size?: "sm" | "md" };
const ListContext = createContext<Shared | null>(null);

// The poorest range is darkest and the best is lightest, the convention for bullet graphs.
const rangeInk = (i: number, n: number) => (n <= 1 ? 0.08 : 0.22 - (0.16 * i) / (n - 1));

const grid = "grid-cols-[fit-content(42%)_minmax(64px,1fr)_max-content_max-content]";

export type BulletListProps = React.ComponentProps<"div"> & {
  /** Names the group for screen readers: "Mission-capable rate by fleet". */
  label: string;
  /** The shared scale. Every bullet inside draws on it, so lengths compare down the list. */
  max: number;
  min?: number;
  /** Row density for every bullet inside. */
  size?: "sm" | "md";
  /** Print the scale's ends and midpoint under the bars. */
  axis?: boolean;
  formatValue?: (value: number) => string;
};

/** A stack of bullets on one scale: labels, bars, values and deltas line up in shared columns. */
export function BulletList({ label, max, min = 0, size, axis = false, formatValue = (v) => String(v), className, children, onKeyDown, onFocus, ...rest }: BulletListProps) {
  const root = useRef<HTMLDivElement>(null);
  const shared = useMemo(() => ({ min, max, size }), [min, max, size]);
  const rows = () => Array.from(root.current?.querySelectorAll<HTMLElement>('[data-slot="bullet-chart"]') ?? []);

  // One tab stop for the list. Rows come and go as children, so the roving tabindex is kept on the DOM.
  useEffect(() => {
    const all = rows();
    const current = all.find((r) => r.tabIndex === 0) ?? all[0];
    all.forEach((r) => (r.tabIndex = r === current ? 0 : -1));
  });

  return (
    <ListContext.Provider value={shared}>
      <div
        ref={root}
        role="group"
        aria-label={label}
        data-slot="bullet-list"
        className={cn("@container grid w-full min-w-0 items-center gap-x-3", grid, className)}
        onFocus={(e) => {
          onFocus?.(e);
          const row = (e.target as HTMLElement).closest<HTMLElement>('[data-slot="bullet-chart"]');
          if (row) rows().forEach((r) => (r.tabIndex = r === row ? 0 : -1));
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          const all = rows();
          const i = all.indexOf(document.activeElement as HTMLElement);
          if (i < 0) return;
          const to = e.key === "ArrowDown" ? Math.min(all.length - 1, i + 1) : e.key === "ArrowUp" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : -1;
          if (to < 0) return;
          e.preventDefault();
          all[to].focus();
        }}
        {...rest}
      >
        {children}
        {axis && (
          <div aria-hidden className="col-start-2 flex justify-between pt-0.5 text-2xs text-fg-4 tabular @max-[400px]:col-span-full @max-[400px]:col-start-1">
            <span>{formatValue(min)}</span>
            <span>{formatValue((min + max) / 2)}</span>
            <span>{formatValue(max)}</span>
          </div>
        )}
      </div>
    </ListContext.Provider>
  );
}

export type BulletChartProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What is being measured: "Tanker wing", "Engines overhauled". */
  label: string;
  /** The measure. null shows a dash: no data, not zero. */
  value: number | null;
  /** The goal, drawn as a tick across the bar. */
  target?: number;
  /** A second reference, usually the prior period, drawn as a notch on the top edge. */
  comparative?: number;
  targetLabel?: string;
  comparativeLabel?: string;
  /** Qualitative ranges behind the bar, in ascending order, poorest first. */
  ranges?: BulletRange[];
  /** The scale. Inside a BulletList the list's scale wins. Defaults to 0 and the largest number given. */
  min?: number;
  max?: number;
  /** Whether beating the target means being above it or below it (cost, defects, downtime). */
  better?: "higher" | "lower";
  /** Text after every number: "%", " hrs". */
  suffix?: string;
  /** Intl options for every number. */
  format?: Format;
  locale?: string;
  size?: "sm" | "md";
  loading?: boolean;
};

export function BulletChart({
  label,
  value,
  target,
  comparative,
  targetLabel = "Goal",
  comparativeLabel = "Prior",
  ranges,
  min: minProp,
  max: maxProp,
  better = "higher",
  suffix = "",
  format,
  locale: localeProp,
  size: sizeProp,
  loading = false,
  className,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...rest
}: BulletChartProps) {
  const list = useContext(ListContext);
  const locale = useLocale(localeProp);
  const [open, setOpen] = useState(false);
  const size = sizeProp ?? list?.size ?? "md";
  const has = value != null && Number.isFinite(value) && !loading;
  const v = has ? (value as number) : 0;

  const min = list?.min ?? minProp ?? 0;
  const max = list?.max ?? maxProp ?? Math.max(1, v, target ?? 0, comparative ?? 0, ranges?.[ranges.length - 1]?.to ?? 0);
  const pct = (n: number) => Math.min(100, Math.max(0, ((n - min) / (max - min || 1)) * 100));

  const nf = useMemo(() => new Intl.NumberFormat(locale, format), [locale, format]);
  const fmt = (n: number) => `${nf.format(n)}${suffix}`;

  const bands = useMemo(() => {
    const out = (ranges ?? []).map((r, i, all) => ({ from: i > 0 ? all[i - 1].to : min, to: r.to, label: r.label, ink: rangeInk(i, all.length) }));
    return out.filter((b) => b.to > b.from);
  }, [ranges, min]);
  const band = has ? (bands.find((b) => v <= b.to) ?? bands[bands.length - 1]) : undefined;

  // Against the goal: how far, which way, and whether that is good news.
  const gap = has && target != null ? v - target : null;
  const met = gap == null ? null : better === "higher" ? gap >= 0 : gap <= 0;
  const gapText = gap == null ? "" : gap === 0 ? `on ${targetLabel.toLowerCase()}` : `${fmt(Math.abs(gap))} ${gap > 0 ? "above" : "below"} ${targetLabel.toLowerCase()}`;
  const valueText = !has
    ? loading
      ? "Loading"
      : "No data"
    : [fmt(v), target != null ? `${targetLabel.toLowerCase()} ${fmt(target)}` : "", gapText, comparative != null ? `${comparativeLabel.toLowerCase()} ${fmt(comparative)}` : "", band?.label ? `in the ${band.label} range` : ""]
        .filter(Boolean)
        .join(", ");

  const sm = size === "sm";
  const at = pct(v);

  return (
    <Meter.Root
      value={Math.min(max, Math.max(min, v))}
      min={min}
      max={max}
      aria-label={label}
      aria-valuetext={valueText}
      aria-busy={loading || undefined}
      tabIndex={list ? undefined : 0}
      data-slot="bullet-chart"
      data-size={size}
      data-state={loading ? "loading" : !has ? "empty" : met == null ? "ready" : met ? "met" : "missed"}
      className={cn(
        "group/bullet relative grid min-w-0 items-center gap-x-3 rounded-md outline-none",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
        list ? "col-span-full grid-cols-subgrid" : cn("w-full", grid),
        // In a narrow container the bar drops to its own full-width line under the name and figures.
        "@max-[400px]:gap-y-1 @max-[400px]:py-1.5",
        sm ? "min-h-[26px] text-[12px]" : "min-h-8 text-[12.5px]",
        className,
      )}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (e.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        setOpen(false);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        if (e.currentTarget.matches(":focus-visible")) setOpen(true);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        setOpen(false);
      }}
      {...rest}
    >
      <span aria-hidden className="min-w-0 truncate text-fg-2 @max-[400px]:col-span-2 transition-colors duration-150 group-hover/bullet:text-fg group-focus-visible/bullet:text-fg">
        {label}
      </span>

      <span aria-hidden className={cn("relative block min-w-0 @max-[400px]:col-span-full @max-[400px]:row-start-2", sm ? "h-3" : "h-[18px]")}>
        {bands.length === 0 && <span className={cn("absolute inset-0 bg-fg/[0.07]", loading && "motion-safe:animate-pulse-soft")} />}
        {bands.map((b, i) => (
          <span key={i} className={cn("absolute inset-y-0 bg-fg", loading && "motion-safe:animate-pulse-soft")} style={{ left: `${pct(b.from)}%`, width: `${pct(b.to) - pct(b.from)}%`, opacity: b.ink }} />
        ))}
        {has && (
          // The measure grows from the scale's start on first paint, then glides to each new value.
          <span
            className={cn(
              "absolute inset-x-0 top-1/2 origin-left bg-fg [transform:translateY(-50%)_scaleX(var(--bullet))] starting:[transform:translateY(-50%)_scaleX(0)]",
              "transition-transform duration-300 ease-in-out-quart motion-reduce:transition-none",
              sm ? "h-1" : "h-1.5",
            )}
            style={{ "--bullet": at / 100 } as React.CSSProperties}
          />
        )}
        {target != null && !loading && (
          <span className="absolute -inset-y-px w-0.5 -translate-x-1/2 bg-fg transition-[left] duration-300 ease-in-out-quart motion-reduce:transition-none" style={{ left: `${pct(target)}%` }} />
        )}
        {comparative != null && !loading && (
          <svg
            width="7"
            height="5"
            viewBox="0 0 7 5"
            className="absolute -top-px -translate-x-1/2 text-fg-2 transition-[left] duration-300 ease-in-out-quart motion-reduce:transition-none"
            style={{ left: `${pct(comparative)}%` }}
          >
            <path d="M0 0h7L3.5 5Z" fill="currentColor" className="stroke-raised" strokeWidth="0.75" />
          </svg>
        )}

        {open && has && (
          <span
            role="presentation"
            className="pointer-events-none absolute bottom-full z-(--z-tooltip) block pb-1.5 opacity-100 transition-opacity duration-150 starting:opacity-0"
            style={{ left: `${at}%`, translate: `${-Math.min(88, Math.max(12, at))}% 0` }}
          >
            <span className="block min-w-[148px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
              <span className="mb-1.5 block whitespace-nowrap text-[11.5px] text-fg-2">{label}</span>
              <span className="flex flex-col gap-1">
                <span className="flex items-center gap-2 whitespace-nowrap text-[12px]">
                  <span className="h-1 w-2 shrink-0 bg-fg" />
                  <span className="flex-1 text-fg-2">Actual</span>
                  <span className="pl-3 font-medium text-fg tabular">{fmt(v)}</span>
                </span>
                {target != null && (
                  <span className="flex items-center gap-2 whitespace-nowrap text-[12px]">
                    <span className="flex w-2 shrink-0 justify-center">
                      <span className="h-2.5 w-0.5 bg-fg" />
                    </span>
                    <span className="flex-1 text-fg-2">{targetLabel}</span>
                    <span className="pl-3 font-medium text-fg tabular">{fmt(target)}</span>
                  </span>
                )}
                {comparative != null && (
                  <span className="flex items-center gap-2 whitespace-nowrap text-[12px]">
                    <svg width="8" height="6" viewBox="0 0 7 5" className="shrink-0 text-fg-2">
                      <path d="M0 0h7L3.5 5Z" fill="currentColor" />
                    </svg>
                    <span className="flex-1 text-fg-2">{comparativeLabel}</span>
                    <span className="pl-3 font-medium text-fg tabular">{fmt(comparative)}</span>
                  </span>
                )}
                {band?.label && (
                  <span className="mt-0.5 flex items-center gap-2 whitespace-nowrap border-t border-line pt-1.5 text-[12px]">
                    <span className="size-2 shrink-0 rounded-[2px] bg-fg" style={{ opacity: band.ink + 0.1 }} />
                    <span className="flex-1 text-fg-3">{band.label}</span>
                    <span className="pl-3 text-fg-2 tabular">
                      {nf.format(band.from)}–{fmt(band.to)}
                    </span>
                  </span>
                )}
              </span>
            </span>
          </span>
        )}
      </span>

      <span aria-hidden className="text-right font-medium text-fg tabular">
        {loading ? <span className="inline-block h-2.5 w-8 rounded-sm bg-fg/[0.07] align-middle motion-safe:animate-pulse-soft" /> : has ? <NumberFlow value={v} locales={locale} format={format} suffix={suffix} /> : <span className="text-fg-4">–</span>}
      </span>

      {/* The gap to goal: an arrow for direction, danger only when the goal is missed. */}
      <span aria-hidden className={cn("flex min-w-[46px] items-center justify-end gap-0.5 text-[11.5px] tabular", met === false ? "text-danger" : "text-fg-3")}>
        {gap != null && (gap === 0 ? <Check size={12} /> : gap > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
        {gap != null && gap !== 0 && <NumberFlow value={Math.abs(gap)} locales={locale} format={format} suffix={suffix} />}
      </span>
    </Meter.Root>
  );
}
