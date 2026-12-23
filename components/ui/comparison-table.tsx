"use client";
import { Switch } from "@base-ui/react/switch";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Check, Minus, Star } from "@/lib/icons";
import { spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type ComparisonValue = string | number | boolean | null | undefined;

export type ComparisonOption = {
  id: string;
  name: string;
  /** A quiet line under the name: a quote number, a model, a tier. */
  detail?: React.ReactNode;
};

export type ComparisonRow = {
  id: string;
  label: string;
  /** A longer explanation, shown as the label's title. */
  hint?: string;
  /** Option id → value. Numbers get deltas and a best mark; booleans read Yes or No. */
  values: Record<string, ComparisonValue>;
  /** Formats a number, and the size of a delta. */
  format?: (value: number) => string;
  /** Renders a cell yourself. The raw value still decides identical rows, best and deltas. */
  render?: (value: ComparisonValue, option: ComparisonOption) => React.ReactNode;
  /** Which direction wins. Marks the best value in the row and colors deltas. */
  better?: "lower" | "higher";
  /** Mark these options as best, whatever the numbers say. */
  best?: string[];
  /** Set false to leave deltas off this row. */
  delta?: boolean;
};

export type ComparisonSection = { id: string; label: string; rows: ComparisonRow[] };

const same = (a: ComparisonValue, b: ComparisonValue) => (a == null && b == null) || a === b || (a != null && b != null && String(a) === String(b));
const plain = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

/** True when every option has the same value for the row. */
export function isIdenticalRow(row: ComparisonRow, options: readonly ComparisonOption[]) {
  return options.every((o) => same(row.values[o.id], row.values[options[0].id]));
}

/** The option ids holding the best value in a row: the stated ones, else the extreme in the `better` direction. Nothing when all are equal. */
export function bestInRow(row: ComparisonRow, options: readonly ComparisonOption[]): string[] {
  if (row.best) return row.best;
  if (!row.better) return [];
  const nums = options.map((o) => row.values[o.id]).filter((v): v is number => typeof v === "number");
  if (nums.length < 2) return [];
  const top = row.better === "lower" ? Math.min(...nums) : Math.max(...nums);
  if (nums.every((n) => n === top)) return [];
  return options.filter((o) => row.values[o.id] === top).map((o) => o.id);
}

/* ------------------------------------------------------------------ */
/* ComparisonTable                                                     */
/* ------------------------------------------------------------------ */

export type ComparisonTableProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Two to five things being compared. */
  options: ComparisonOption[];
  sections: ComparisonSection[];
  caption: string;
  /** The key action under each option's name: Select, Award, Request quote. */
  renderAction?: (option: ComparisonOption) => React.ReactNode;
  differencesOnly?: boolean;
  defaultDifferencesOnly?: boolean;
  onDifferencesOnlyChange?: (on: boolean) => void;
  /** The option the others are measured against. It moves first and stays pinned; numeric cells show their delta from it. */
  baseline?: string | null;
  defaultBaseline?: string | null;
  onBaselineChange?: (id: string | null) => void;
  /** Let people choose the baseline from the column headers. */
  pinnable?: boolean;
  /** "auto" stacks to one option at a time, with a switcher, when the container is narrower than `stackBelow`. */
  layout?: "auto" | "table" | "stacked";
  stackBelow?: number;
  /** In the stacked layout, the option on screen. */
  active?: string;
  defaultActive?: string;
  onActiveChange?: (id: string) => void;
  /** Pixel width of the pinned attribute column. */
  labelWidth?: number;
  /** Minimum pixel width of an option column; past it the table scrolls sideways and snaps on touch. */
  columnWidth?: number;
};

export function ComparisonTable({
  options,
  sections,
  caption,
  renderAction,
  differencesOnly: diffProp,
  defaultDifferencesOnly = false,
  onDifferencesOnlyChange,
  baseline: baselineProp,
  defaultBaseline = null,
  onBaselineChange,
  pinnable = true,
  layout = "auto",
  stackBelow = 520,
  active: activeProp,
  defaultActive,
  onActiveChange,
  labelWidth = 172,
  columnWidth = 168,
  className,
  ...rest
}: ComparisonTableProps) {
  const [diffOnly, setDiffOnly] = useControllableState({ value: diffProp, defaultValue: defaultDifferencesOnly, onChange: onDifferencesOnlyChange });
  const [baselineRaw, setBaseline] = useControllableState<string | null>({ value: baselineProp, defaultValue: defaultBaseline, onChange: onBaselineChange });
  const [activeRaw, setActive] = useControllableState({ value: activeProp, defaultValue: defaultActive ?? options[0]?.id ?? "", onChange: onActiveChange });
  const [width, setWidth] = useState<number>();
  const [scrolled, setScrolled] = useState({ x: false, y: false });
  const root = useRef<HTMLDivElement>(null);
  const uid = useId();
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const baseline = options.some((o) => o.id === baselineRaw) ? baselineRaw : null;
  const active = options.some((o) => o.id === activeRaw) ? activeRaw : (options[0]?.id ?? "");
  const stacked = layout === "stacked" || (layout === "auto" && width != null && width < stackBelow);
  // The baseline leads, so every other column reads against the one beside the labels.
  const ordered = useMemo(() => (baseline ? [...options.filter((o) => o.id === baseline), ...options.filter((o) => o.id !== baseline)] : options), [options, baseline]);
  const shown = stacked ? ordered.filter((o) => o.id === active) : ordered;
  const baseOption = options.find((o) => o.id === baseline);
  // Pin the baseline only when there is room left over to scroll the others past it.
  const pinBaseline = !stacked && !!baseline && width != null && width >= labelWidth + columnWidth * 2.5;

  const identical = useMemo(() => new Set(sections.flatMap((s) => s.rows.filter((r) => isIdenticalRow(r, options)).map((r) => r.id))), [sections, options]);
  const hiddenCount = diffOnly ? identical.size : 0;
  const anyBest = sections.some((s) => s.rows.some((r) => bestInRow(r, options).length > 0));
  const span = shown.length + 1;

  const cellText = (row: ComparisonRow, option: ComparisonOption) => {
    const v = row.values[option.id];
    if (row.render) return row.render(v, option);
    if (v == null || v === "") return <span className="text-fg-4">—</span>;
    if (typeof v === "boolean")
      return (
        <span className={cn("inline-flex items-center gap-1.5", !v && "text-fg-3")}>
          {v ? <Check size={14} className="shrink-0" /> : <Minus size={14} className="shrink-0 text-fg-4" />}
          {v ? "Yes" : "No"}
        </span>
      );
    if (typeof v === "number") return <span className="tabular">{row.format ? row.format(v) : plain.format(v)}</span>;
    return v;
  };

  const delta = (row: ComparisonRow, option: ComparisonOption) => {
    if (!baseline || option.id === baseline || row.delta === false) return null;
    const v = row.values[option.id];
    const b = row.values[baseline];
    if (typeof v !== "number" || typeof b !== "number") return null;
    const d = v - b;
    if (d === 0) return <span className="text-fg-4">Same as baseline</span>;
    const size = row.format ? row.format(Math.abs(d)) : plain.format(Math.abs(d));
    const good = row.better ? (row.better === "lower" ? d < 0 : d > 0) : null;
    return (
      <span className={cn("inline-flex items-center gap-1 tabular", good == null ? "text-fg-3" : good ? "text-success" : "text-danger")}>
        {/* The triangle and the sign carry the direction; color only adds whether that direction is good. */}
        <svg width={8} height={8} viewBox="0 0 8 8" aria-hidden className={cn("shrink-0", d < 0 && "rotate-180")}>
          <path d="M4 1 7.5 7h-7z" fill="currentColor" />
        </svg>
        <span aria-hidden>
          {d > 0 ? "+" : "−"}
          {size}
        </span>
        <span className="sr-only">
          {size} {d > 0 ? "more" : "less"} than {baseOption?.name}
          {good == null ? "" : good ? ", better" : ", worse"}
        </span>
      </span>
    );
  };

  const fold = "grid h-full grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-200 ease-in-out-quart in-data-folded:grid-rows-[0fr] in-data-folded:opacity-0 motion-reduce:transition-none";

  return (
    <div
      ref={root}
      data-layout={stacked ? "stacked" : "table"}
      data-scroll-x={scrolled.x || undefined}
      data-scroll-y={scrolled.y || undefined}
      className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-frame", className)}
      {...rest}
    >
      <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-1.5">
        <label className="flex cursor-pointer select-none items-center gap-2 text-[12.5px] text-fg">
          <Switch.Root
            checked={diffOnly}
            onCheckedChange={setDiffOnly}
            className={cn(
              "relative flex h-4 w-7 shrink-0 items-center rounded-full bg-line-2 px-0.5 transition-colors duration-150 data-checked:bg-fg",
              "before:absolute before:-inset-3 before:content-[''] pointer-fine:before:hidden",
              focusRing,
            )}
          >
            <Switch.Thumb className="size-3 rounded-full bg-frame shadow-[var(--shadow)] transition-transform duration-150 ease-out-expo data-checked:translate-x-3 motion-reduce:transition-none" />
          </Switch.Root>
          Show differences only
        </label>
        <span role="status" aria-live="polite" className="ml-auto text-[12px] text-fg-3 tabular">
          {diffOnly ? `${hiddenCount} identical ${hiddenCount === 1 ? "row" : "rows"} hidden` : `${identical.size} of ${sections.reduce((n, s) => n + s.rows.length, 0)} rows identical`}
        </span>
      </div>

      {stacked && options.length > 1 && (
        <div role="radiogroup" aria-label="Option shown" className="flex shrink-0 gap-0.5 border-b border-line p-1.5">
          {ordered.map((o, i) => {
            const on = o.id === active;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(o.id)}
                onKeyDown={(e) => {
                  const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = ordered[(i + step + ordered.length) % ordered.length];
                  setActive(next.id);
                  (e.currentTarget.parentElement?.children[ordered.indexOf(next)] as HTMLElement | undefined)?.focus();
                }}
                className={cn(
                  "relative h-7 min-w-0 flex-1 select-none rounded-md px-2 text-[12.5px] transition-[color,scale] duration-150 active:scale-[0.97]",
                  "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
                  focusRing,
                  on ? "font-medium text-fg" : "text-fg-3 hover:text-fg",
                )}
              >
                {on && (
                  // One pill slides between the options instead of each fading on its own.
                  <motion.span layoutId={`${uid}-pill`} transition={reduce ? { duration: 0 } : spring.snappy} className="absolute inset-0 rounded-md bg-hover ring-1 ring-line-2" />
                )}
                <span className="relative block truncate">{o.name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div
        onScroll={(e) => {
          const x = Math.abs(e.currentTarget.scrollLeft) > 1;
          const y = e.currentTarget.scrollTop > 1;
          if (x !== scrolled.x || y !== scrolled.y) setScrolled({ x, y });
        }}
        style={{ scrollPaddingLeft: stacked ? undefined : labelWidth + (pinBaseline ? columnWidth : 0) }}
        className="max-h-[inherit] min-h-0 flex-1 overflow-auto overscroll-x-contain pointer-coarse:snap-x pointer-coarse:snap-mandatory"
      >
        {/* The last row's hairline tucks under the card's own border. */}
        <table style={{ minWidth: stacked ? undefined : labelWidth + shown.length * columnWidth }} className="-mb-px w-full table-fixed border-separate border-spacing-0 text-[13px]">
          <caption className="sr-only">
            {caption}
            {baseOption ? `. Deltas are against ${baseOption.name}.` : ""}
          </caption>
          <colgroup>
            <col style={{ width: stacked ? "42%" : labelWidth }} />
            {shown.map((o) => (
              <col key={o.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className={cn(head, "left-0 z-[calc(var(--z-sticky)+2)] px-3 pb-2.5 align-bottom", edge)}>
                <span className="sr-only">Attribute</span>
                <span aria-hidden className="font-mono text-2xs font-normal uppercase tracking-[0.08em] text-fg-4">
                  {options.length} options
                </span>
              </th>
              {shown.map((o) => {
                const isBase = o.id === baseline;
                const pinned = isBase && pinBaseline;
                return (
                  <th
                    key={o.id}
                    scope="col"
                    data-baseline={isBase || undefined}
                    style={pinned ? { left: labelWidth } : undefined}
                    className={cn(head, "snap-start px-3 py-2.5 align-top", pinned ? cn("z-[calc(var(--z-sticky)+2)]", edge) : "z-[calc(var(--z-sticky)+1)]")}
                  >
                    <span className="flex items-start gap-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium leading-5 text-fg">{o.name}</span>
                        {(o.detail != null || isBase) && (
                          <span className="block truncate text-[12px] font-normal leading-4 text-fg-3">
                            {isBase && <span className="text-fg-2">Baseline{o.detail != null ? " · " : ""}</span>}
                            {o.detail}
                          </span>
                        )}
                      </span>
                      {pinnable && options.length > 1 && (
                        <button
                          type="button"
                          aria-pressed={isBase}
                          aria-label={isBase ? `${o.name} is the baseline. Press to clear it.` : `Compare the others against ${o.name}`}
                          title={isBase ? "Clear baseline" : "Use as baseline"}
                          onClick={() => setBaseline(isBase ? null : o.id)}
                          className={cn(
                            "relative inline-flex size-5 shrink-0 select-none items-center justify-center rounded-md transition-[background-color,color,scale] duration-150 active:scale-[0.9]",
                            "before:absolute before:-inset-2.5 before:content-[''] pointer-fine:before:-inset-1",
                            focusRing,
                            isBase ? "bg-fg text-frame hover:bg-fg/90" : "text-fg-4 hover:bg-hover hover:text-fg",
                          )}
                        >
                          <svg width={12} height={12} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M9.75 2.5 13.5 6.25M10.75 3.5 7.5 6.75 4.25 7.5l4.25 4.25.75-3.25 3.25-3.25M6.25 9.75 2.75 13.25" />
                          </svg>
                        </button>
                      )}
                    </span>
                    {renderAction && <span className="mt-2 block">{renderAction(o)}</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          {sections.map((section) => {
            const hidden = section.rows.filter((r) => identical.has(r.id)).length;
            const allHidden = diffOnly && hidden === section.rows.length;
            return (
              <tbody key={section.id}>
                <tr data-folded={allHidden || undefined} aria-hidden={allHidden || undefined}>
                  <th scope="rowgroup" className={cn("sticky left-0 z-[2] h-0 bg-raised p-0 text-left font-normal")}>
                    <div className={fold}>
                      <div className="min-h-0 overflow-hidden">
                        <div className="flex h-7 items-center gap-2 border-b border-line px-3 font-mono text-2xs uppercase tracking-[0.08em] text-fg-3">
                          <span className="truncate">{section.label}</span>
                        </div>
                      </div>
                    </div>
                  </th>
                  <td colSpan={span - 1} className="h-0 bg-raised p-0">
                    <div className={fold}>
                      <div className="min-h-0 overflow-hidden">
                        <div className="flex h-7 items-center border-b border-line px-3 text-[12px] text-fg-4">{diffOnly && hidden > 0 && !allHidden ? `${hidden} identical hidden` : null}</div>
                      </div>
                    </div>
                  </td>
                </tr>
                {section.rows.map((row) => {
                  const folded = diffOnly && identical.has(row.id);
                  const best = bestInRow(row, options);
                  return (
                    <tr key={row.id} data-folded={folded || undefined} aria-hidden={folded || undefined} inert={folded} className="group/row">
                      <th scope="row" className={cn("sticky left-0 z-[2] h-0 bg-frame p-0 text-left align-top font-normal", edge)}>
                        <div className={fold}>
                          <div className="min-h-0 overflow-hidden">
                            <div title={row.hint} className="flex h-full min-h-10 items-center border-b border-line px-3 py-2 text-[12.5px] leading-[18px] text-fg-2 transition-colors duration-150 group-hover/row:bg-hover">
                              {row.label}
                            </div>
                          </div>
                        </div>
                      </th>
                      {shown.map((o) => {
                        const isBest = best.includes(o.id);
                        const d = delta(row, o);
                        const pinned = o.id === baseline && pinBaseline;
                        return (
                          <td key={o.id} style={pinned ? { left: labelWidth } : undefined} className={cn("h-0 p-0 align-top", pinned && cn("sticky z-[2] bg-frame", edge))}>
                            <div className={fold}>
                              <div className="min-h-0 overflow-hidden">
                                <div className="flex h-full min-h-10 flex-col justify-center border-b border-line px-3 py-2 leading-[18px] transition-colors duration-150 group-hover/row:bg-hover">
                                  <span className={cn("flex min-w-0 items-center gap-1.5 text-fg", isBest && "font-medium")}>
                                    <span className="min-w-0 [overflow-wrap:anywhere]">{cellText(row, o)}</span>
                                    {isBest && (
                                      <>
                                        <Star size={12} className="shrink-0 fill-current text-success" />
                                        <span className="sr-only">Best value</span>
                                      </>
                                    )}
                                  </span>
                                  {d && <span className="text-[12px] leading-4">{d}</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>

      {(anyBest || baseOption) && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-line px-3 py-1.5 text-[12px] text-fg-3">
          {anyBest && (
            <span className="inline-flex items-center gap-1.5">
              <Star size={12} className="fill-current text-success" />
              Best value in the row
            </span>
          )}
          {baseOption && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <svg width={8} height={8} viewBox="0 0 8 8" aria-hidden className="shrink-0">
                <path d="M4 1 7.5 7h-7z" fill="currentColor" />
              </svg>
              <span className="truncate">Difference from {baseOption.name}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

const head = cn(
  "sticky top-0 border-b border-line bg-frame text-left font-normal",
  "before:pointer-events-none before:absolute before:inset-x-0 before:top-full before:h-2 before:bg-linear-to-b before:from-overlay before:to-transparent before:opacity-0 before:transition-opacity before:duration-200 before:content-[''] in-data-scroll-y:before:opacity-40",
);
// A pinned column casts a short shade only while other columns are scrolled beneath it.
const edge =
  "after:pointer-events-none after:absolute after:inset-y-0 after:left-full after:w-2 after:border-l after:border-line after:bg-linear-to-r after:from-overlay/60 after:to-transparent after:opacity-0 after:transition-opacity after:duration-200 after:content-[''] in-data-scroll-x:after:opacity-100";
