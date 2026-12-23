"use client";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { useControllableState } from "@/lib/use-controllable-state";
import { ease, spring } from "@/lib/motion";
import { Check, ChevronDown } from "@/lib/icons";

const noop = () => () => {};
function useLocale(locale?: string) {
  const detected = useSyncExternalStore(noop, () => Intl.NumberFormat().resolvedOptions().locale, () => "en-US");
  return locale ?? detected;
}

export type BarListItem = {
  /** Stable identity, so a row keeps its place in the DOM while it changes rank. */
  key: string;
  label: string;
  value: number;
  /** A second, quieter line of text after the label: a code, an owner, a unit. */
  hint?: string;
  /** A 14–16px mark before the label. */
  icon?: React.ReactNode;
  /** Makes the row a link. */
  href?: string;
};

export type BarListProps = Omit<React.ComponentProps<"div">, "children" | "onSelect"> & {
  items: BarListItem[];
  /** Names the list for screen readers. */
  label: string;
  /** Column headings above the rows, e.g. "Cause" and "Minutes". Omit both for no header. */
  nameHeading?: string;
  valueHeading?: string;
  /** Rank by value, or keep the order given. */
  sort?: "desc" | "asc" | "none";
  /** Rows shown before the rest fold behind a "Show all" button. */
  limit?: number;
  /** Print each row's share of the total beside its value. */
  share?: boolean;
  formatValue?: (value: number) => string;
  /** Text-color class for the bars, e.g. "text-danger". Defaults to the foreground. */
  tone?: string;
  /** Rows become toggle buttons: the selected key (controlled). Null is none. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelectedChange?: (key: string | null, item: BarListItem | null) => void;
  /** Turns selection on when you only want the uncontrolled behavior. Implied by any of the three props above. */
  selectable?: boolean;
  locale?: string;
  /** Loading: skeleton rows with no items, or the last items dimmed while they refresh. */
  loading?: boolean;
  emptyLabel?: string;
  /** Grow the bars from the left the first time the list scrolls into view. */
  animated?: boolean;
};

const ROW = "relative flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-2.5 text-left text-[13px]";

export function BarList({
  items,
  label,
  nameHeading,
  valueHeading,
  sort = "desc",
  limit,
  share = false,
  formatValue,
  tone,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  selectable: selectableProp,
  locale: localeProp,
  loading = false,
  emptyLabel = "Nothing to rank yet",
  animated = true,
  className,
  ...rest
}: BarListProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const listId = useId();
  const [open, setOpen] = useState(false);
  const selectable = selectableProp ?? (selectedProp !== undefined || onSelectedChange !== undefined || defaultSelected != null);
  const [selected, setSelected] = useControllableState<string | null>({
    value: selectedProp,
    defaultValue: defaultSelected,
    onChange: (key) => onSelectedChange?.(key, items.find((i) => i.key === key) ?? null),
  });

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const pct = useMemo(() => {
    const pf = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
    return (v: number) => pf.format(v);
  }, [locale]);

  const { ranked, max, total } = useMemo(() => {
    const ranked = sort === "none" ? items : [...items].sort((a, b) => (sort === "desc" ? b.value - a.value : a.value - b.value));
    // A bar is a length, so it has nothing to say about a negative value; those rows keep their number and draw no bar.
    const max = Math.max(0, ...items.map((i) => i.value));
    const total = items.reduce((sum, i) => sum + Math.max(0, i.value), 0);
    return { ranked, max, total };
  }, [items, sort]);

  const n = ranked.length;
  const folds = limit != null && n > limit;
  // A selected row never hides behind the fold: collapsing keeps it in view below the top rows.
  const visible = useMemo(() => {
    if (!folds || open) return ranked;
    const top = ranked.slice(0, limit);
    const picked = selected != null && !top.some((i) => i.key === selected) ? ranked.find((i) => i.key === selected) : undefined;
    return picked ? [...top.slice(0, Math.max(0, (limit as number) - 1)), picked] : top;
  }, [ranked, folds, open, limit, selected]);

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const drawn = !animated || inView;
  // Every value column is as wide as the widest value, so the labels' right edge is one straight line.
  const valueCh = Math.max(2, ...ranked.map((i) => fmt(i.value).length));
  const flow = reduce ? { duration: 0 } : spring.soft;
  const header = nameHeading != null || valueHeading != null;

  const move = (e: React.KeyboardEvent<HTMLElement>) => {
    // Arrow keys walk the rows as well as Tab, which is the faster way down a long ranking.
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const rows = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-bar-row]") ?? []);
    const at = rows.indexOf(e.currentTarget);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : rows.length - 1;
    if (!rows[to]) return;
    e.preventDefault();
    rows[to].focus();
  };

  return (
    <div
      ref={root}
      data-slot="bar-list"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 flex-col text-fg", className)}
      {...rest}
    >
      {header && (
        <div aria-hidden className="mb-1.5 flex items-center justify-between gap-3 px-2.5 text-2xs font-mono uppercase tracking-[0.08em] text-fg-4">
          <span className="truncate">{nameHeading}</span>
          <span className="shrink-0">{valueHeading}</span>
        </div>
      )}

      {skeleton ? (
        <div aria-hidden className="flex flex-col gap-1 motion-safe:animate-pulse-soft">
          {[1, 0.74, 0.55, 0.38, 0.24].slice(0, Math.min(5, limit ?? 5)).map((w) => (
            <div key={w} className="h-8 rounded-md bg-fg/[0.06]" style={{ width: `${w * 100}%` }} />
          ))}
        </div>
      ) : empty ? (
        <div role="status" className="grid h-24 place-items-center rounded-md border border-dashed border-line-2 text-[12.5px] text-fg-3">
          {emptyLabel}
        </div>
      ) : (
        <ol id={listId} aria-label={label} className={cn("flex flex-col gap-1 transition-opacity duration-200", loading && "opacity-50")}>
          <AnimatePresence initial={false}>
            {visible.map((item) => {
              const on = selected === item.key;
              const dim = selectable && selected != null && !on;
              const ratio = max > 0 ? Math.max(0, item.value) / max : 0;
              const interactive = selectable || item.href != null;
              const body = (
                <>
                  {/* The bar sits behind the text and is as long as the value. It is decoration to assistive tech: the number says it. */}
                  <span aria-hidden className={cn("pointer-events-none absolute inset-0", tone ?? "text-fg")}>
                    <motion.span
                      className={cn(
                        "absolute inset-y-0 left-0 rounded-md bg-current transition-opacity duration-150",
                        on ? "opacity-[0.22]" : dim ? "opacity-[0.06]" : "opacity-[0.11]",
                        interactive && !on && "group-hover/row:opacity-[0.16]",
                      )}
                      initial={false}
                      animate={{ width: drawn ? `${ratio * 100}%` : "0%" }}
                      transition={reduce ? { duration: 0 } : { duration: 0.35, ease: ease.out }}
                      // A value above zero always leaves a sliver to see.
                      style={{ minWidth: ratio > 0 && drawn ? 3 : 0 }}
                    />
                  </span>
                  {item.icon != null && <span className="relative grid size-4 shrink-0 place-items-center text-fg-3">{item.icon}</span>}
                  <span className={cn("relative min-w-0 truncate transition-colors duration-150", dim ? "text-fg-3" : "text-fg")}>{item.label}</span>
                  {item.hint != null && (
                    // The hint gives up all of its room before the name loses a letter.
                    <span className="relative min-w-0 shrink-[9999] truncate text-[12px] text-fg-3">{item.hint}</span>
                  )}
                  <span className="relative ml-auto flex shrink-0 items-center gap-2 pl-2 tabular">
                    {/* The check takes the place it always had, so selecting never moves the numbers. */}
                    {selectable && (
                      <span className="grid size-3.5 place-items-center">
                        <AnimatePresence initial={false}>
                          {on && (
                            <motion.span
                              key="check"
                              initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, transition: { duration: 0.08 } }}
                              transition={reduce ? { duration: 0.1 } : spring.pop}
                            >
                              <Check size={14} aria-hidden className="text-fg" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </span>
                    )}
                    {share && <span className="w-[4ch] text-right text-[12px] text-fg-3">{total > 0 ? pct(Math.max(0, item.value) / total) : "–"}</span>}
                    <span className={cn("text-right font-medium transition-colors duration-150", dim ? "text-fg-3" : "text-fg")} style={{ minWidth: `${valueCh}ch` }}>
                      {fmt(item.value)}
                    </span>
                  </span>
                </>
              );
              const interactiveClass = cn(
                ROW,
                "group/row cursor-pointer outline-none transition-[scale] duration-100 active:scale-[0.99]",
                "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
                // 32px rows, 44px targets: the pseudo-element takes the gap above and below on touch.
                "before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] pointer-fine:before:-inset-y-0.5",
              );
              return (
                <motion.li
                  key={item.key}
                  layout={reduce ? false : "position"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ layout: flow, opacity: { duration: 0.15 } }}
                  data-state={on ? "selected" : undefined}
                  className="relative"
                >
                  {selectable ? (
                    <button type="button" data-bar-row aria-pressed={on} onClick={() => setSelected(on ? null : item.key)} onKeyDown={move} className={interactiveClass}>
                      {body}
                    </button>
                  ) : item.href != null ? (
                    <a data-bar-row href={item.href} onKeyDown={move} className={interactiveClass}>
                      {body}
                    </a>
                  ) : (
                    <div className={ROW}>{body}</div>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}

      {folds && !skeleton && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className={cn(
            "relative mt-1.5 flex h-7 items-center gap-1 self-start rounded-md px-2.5 text-left text-[12px] text-fg-3 outline-none",
            "transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.97]",
            "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
            "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
          )}
        >
          {/* Both labels are stacked in one cell, so the button is as wide as the longer one and never resizes. */}
          <span className="grid">
            <span className={cn("col-start-1 row-start-1", open && "invisible")}>Show all {n}</span>
            <span className={cn("col-start-1 row-start-1", !open && "invisible")}>Show top {limit}</span>
          </span>
          <ChevronDown size={14} aria-hidden className={cn("transition-transform duration-150 ease-out-expo motion-reduce:transition-none", open && "rotate-180")} />
        </button>
      )}
    </div>
  );
}
