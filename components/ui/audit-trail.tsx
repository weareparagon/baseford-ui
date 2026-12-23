"use client";
import { Menu } from "@base-ui/react/menu";
import { Tooltip } from "@base-ui/react/tooltip";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, useId, useMemo, useState, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/cn";
import { Bolt, ChevronDown, CircleCheck, Warning, X } from "@/lib/icons";
import { dur, ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type AuditOutcome = "success" | "denied" | "failed";

export type AuditActor = {
  name: string;
  /** People get initials in a circle; systems and service accounts get a square glyph and mono type. */
  kind?: "person" | "system" | "service";
  /** A badge number, account id or service principal, shown in the details. */
  id?: string;
};

export type AuditChange = {
  field: string;
  /** null or undefined reads as "empty". */
  before?: string | null;
  after?: string | null;
};

export type AuditEntry = {
  id: string;
  /** When it happened. Shown in UTC; local time is in the tooltip and the accessible text. */
  at: Date | string | number;
  actor: AuditActor;
  /** The verb: "Viewed", "Exported", "Updated", "Signed in". */
  action: string;
  target: { label: string; type?: string };
  outcome: AuditOutcome;
  /** Why it was denied or failed. */
  reason?: string;
  /** Where it came from: an address, a workstation, a site. */
  source?: string;
  changes?: AuditChange[];
  /** Request metadata, shown as label and value in the details: request id, session, client. */
  request?: Record<string, string>;
  /** Position in the hash chain. */
  seq?: number;
  /** This entry's hash. The row shows the first eight characters; the details show all of it. */
  hash?: string;
};

export type AuditFilter = { actors: string[]; actions: string[]; outcomes: AuditOutcome[] };

export type AuditIntegrity = {
  /** The result of verifying the chain, decided by the caller. This component never verifies anything itself. */
  state: "verified" | "gap";
  /** A short line beside the indicator: the range checked, or when. */
  detail?: React.ReactNode;
  /** Where entries are missing: after sequence `after`, `count` entries are absent. Drawn between the rows around it. */
  gaps?: { after: number; count: number }[];
};

const emptyFilter: AuditFilter = { actors: [], actions: [], outcomes: [] };
const toDate = (d: Date | string | number) => (d instanceof Date ? d : new Date(d));
const outcomes: AuditOutcome[] = ["success", "denied", "failed"];
const outcomeWord: Record<AuditOutcome, string> = { success: "Success", denied: "Denied", failed: "Failed" };
const outcomeTone: Record<AuditOutcome, string> = { success: "text-success", denied: "text-danger", failed: "text-warning" };

/** The rows a filter lets through. An empty list in a facet means "any". Use it server-side with the same filter shape. */
export function filterAuditEntries(entries: readonly AuditEntry[], filter: AuditFilter) {
  return entries.filter(
    (e) =>
      (!filter.actors.length || filter.actors.includes(e.actor.name)) &&
      (!filter.actions.length || filter.actions.includes(e.action)) &&
      (!filter.outcomes.length || filter.outcomes.includes(e.outcome)),
  );
}

/** The entry as it is copied: plain JSON with an ISO timestamp, nothing presentational. */
export function auditEntryToJSON(entry: AuditEntry) {
  return JSON.stringify({ ...entry, at: toDate(entry.at).toISOString() }, null, 2);
}

// Fixed locale and zone: the record reads the same on the server, on every client and in every screenshot.
const fmtDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const utcClock = (d: Date) => `${d.toISOString().slice(11, 19)}Z`;

const subscribeNever = () => () => {};
// Local time depends on the reader's zone, so it only exists after hydration.
const useHydrated = () => useSyncExternalStore(subscribeNever, () => true, () => false);

const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

/* ------------------------------------------------------------------ */
/* AuditTrail                                                          */
/* ------------------------------------------------------------------ */

export type AuditTrailProps = Omit<React.ComponentProps<"div">, "children"> & {
  entries: AuditEntry[];
  /** Names the table for assistive tech. */
  caption: string;
  filter?: AuditFilter;
  defaultFilter?: AuditFilter;
  onFilterChange?: (filter: AuditFilter) => void;
  /** Hide the chip bar when filtering happens elsewhere. */
  filterable?: boolean;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Shows the sequence and hash column and the chain indicator in the footer. */
  integrity?: AuditIntegrity;
  order?: "newest" | "oldest";
  /** The reader's zone for the local time. Defaults to the browser's. */
  timeZone?: string;
  size?: "sm" | "md";
  loading?: boolean;
  empty?: React.ReactNode;
};

export function AuditTrail({
  entries,
  caption,
  filter: filterProp,
  defaultFilter = emptyFilter,
  onFilterChange,
  filterable = true,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  integrity,
  order = "newest",
  timeZone,
  size = "sm",
  loading = false,
  empty = "No activity recorded yet",
  className,
  ...rest
}: AuditTrailProps) {
  const [filter, setFilter] = useControllableState({ value: filterProp, defaultValue: defaultFilter, onChange: onFilterChange });
  const [expanded, setExpanded] = useControllableState({ value: expandedProp, defaultValue: defaultExpanded, onChange: onExpandedChange });
  // Opened from the keyboard: the panel is simply there. Opened with the pointer: it grows from its row.
  const [instant, setInstant] = useState(false);
  const reduce = useReducedMotion();
  const hydrated = useHydrated();
  const uid = useId();
  const open = useMemo(() => new Set(expanded), [expanded]);
  const h = size === "sm" ? "h-8" : "h-10";
  const headH = size === "sm" ? "h-8" : "h-9";

  const fmtLocal = useMemo(() => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "long", timeZone }), [timeZone]);

  // Facets come from the whole record, not the filtered one, so a chip never disappears under the pointer.
  const facets = useMemo(() => {
    const count = (key: (e: AuditEntry) => string) => {
      const m = new Map<string, number>();
      for (const e of entries) m.set(key(e), (m.get(key(e)) ?? 0) + 1);
      return [...m].map(([value, n]) => ({ value, n })).sort((a, b) => a.value.localeCompare(b.value));
    };
    return { actors: count((e) => e.actor.name), actions: count((e) => e.action), outcomes: new Map(count((e) => e.outcome).map((o) => [o.value, o.n])) };
  }, [entries]);

  const days = useMemo(() => {
    const sign = order === "newest" ? -1 : 1;
    const rows = filterAuditEntries(entries, filter)
      .map((entry) => ({ entry, date: toDate(entry.at) }))
      .sort((a, b) => (a.date.getTime() - b.date.getTime() || (a.entry.seq ?? 0) - (b.entry.seq ?? 0)) * sign);
    const out: { key: string; label: string; rows: typeof rows }[] = [];
    for (const row of rows) {
      const key = row.date.toISOString().slice(0, 10);
      if (out.at(-1)?.key !== key) out.push({ key, label: fmtDay.format(row.date), rows: [] });
      out.at(-1)!.rows.push(row);
    }
    return out;
  }, [entries, filter, order]);

  const shown = days.reduce((n, d) => n + d.rows.length, 0);
  const active = filter.actors.length + filter.actions.length + filter.outcomes.length;
  const toggle = (id: string, next = !open.has(id), fromKeyboard = false) => {
    if (next === open.has(id)) return;
    setInstant(fromKeyboard);
    setExpanded(next ? [...expanded, id] : expanded.filter((e) => e !== id));
  };
  const flip = <K extends keyof AuditFilter>(key: K, value: AuditFilter[K][number]) => {
    const list = filter[key] as string[];
    setFilter({ ...filter, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] });
  };

  // A gap is drawn above the first row at or below it (newest first), or below it (oldest first).
  const gapBetween = (a: number | undefined, b: number | undefined) => {
    if (a == null || b == null || !integrity?.gaps) return undefined;
    const [lo, hi] = a < b ? [a, b] : [b, a];
    return integrity.gaps.find((g) => g.after >= lo && g.after < hi);
  };

  let previousSeq: number | undefined;
  const span = integrity ? 7 : 6;

  return (
    <Tooltip.Provider delay={300}>
      <div
        data-size={size}
        aria-busy={loading || undefined}
        className={cn("@container relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-frame", className)}
        {...rest}
      >
        {filterable && (
          <div role="group" aria-label="Filter entries" className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-line px-2 py-2">
            <FacetMenu label="Actor" options={facets.actors} selected={filter.actors} onToggle={(v) => flip("actors", v)} />
            <FacetMenu label="Action" options={facets.actions} selected={filter.actions} onToggle={(v) => flip("actions", v)} />
            <span aria-hidden className="mx-0.5 h-4 w-px bg-line-2 @max-[30rem]:hidden" />
            {outcomes.map((o) => {
              const on = filter.outcomes.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  aria-pressed={on}
                  onClick={() => flip("outcomes", o)}
                  className={cn(
                    chip,
                    on ? "border-fg-3 bg-hover text-fg" : "border-line-2 text-fg-2 hover:border-fg-4 hover:text-fg",
                  )}
                >
                  <OutcomeGlyph outcome={o} className={outcomeTone[o]} />
                  {outcomeWord[o]}
                  <span className="text-fg-4 tabular">{facets.outcomes.get(o) ?? 0}</span>
                </button>
              );
            })}
            {active > 0 && (
              <button
                type="button"
                onClick={() => setFilter(emptyFilter)}
                className={cn("relative ml-auto inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[12px] text-fg-3 transition-[color,background-color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.97]", focusRing)}
              >
                <X size={12} />
                Clear
              </button>
            )}
          </div>
        )}

        <div className="max-h-[inherit] min-h-0 flex-1 overflow-auto overscroll-contain">
          <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr>
                <th scope="col" className={cn(th, headH, "w-9 px-0")}>
                  <span className="sr-only">Details</span>
                </th>
                <th scope="col" className={cn(th, headH, "w-[88px] text-left")}>
                  Time <span className="font-normal text-fg-4">UTC</span>
                </th>
                <th scope="col" className={cn(th, headH, "w-[140px] text-left", goneNarrow)}>
                  <span>Actor</span>
                </th>
                <th scope="col" className={cn(th, headH, "text-left")}>
                  Event
                </th>
                <th scope="col" className={cn(th, headH, "w-[92px] text-left @max-[30rem]:w-10 @max-[30rem]:px-0")}>
                  <span className="@max-[30rem]:sr-only">Outcome</span>
                </th>
                <th scope="col" className={cn(th, headH, "w-[128px] text-left", goneMid)}>
                  <span>Source</span>
                </th>
                {integrity && (
                  <th scope="col" className={cn(th, headH, "w-[128px] text-left", goneSmall)}>
                    <span>Seq · hash</span>
                  </th>
                )}
              </tr>
            </thead>

            {loading && entries.length === 0 && (
              <tbody aria-hidden>
                {Array.from({ length: 6 }, (_, r) => (
                  <tr key={r}>
                    <td colSpan={span} className={cn("border-b border-line px-3 last:border-b-0", h)}>
                      <span className="block h-2.5 rounded-full bg-hover motion-safe:animate-pulse-soft" style={{ width: `${[72, 58, 80, 64, 76, 52][r]}%`, animationDelay: `${r * 120}ms` }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            )}

            {days.map((day) => (
              <tbody key={day.key} className="group/day">
                <tr>
                  <th
                    scope="rowgroup"
                    colSpan={span}
                    className={cn(
                      "sticky z-[5] border-b border-line bg-raised px-3 text-left font-mono text-2xs font-normal uppercase tracking-[0.08em] text-fg-3",
                      size === "sm" ? "top-8 h-6" : "top-9 h-7",
                    )}
                  >
                    <time dateTime={day.key}>{day.label}</time>
                    <span className="ml-2 text-fg-4 tabular">{day.rows.length}</span>
                  </th>
                </tr>
                {day.rows.map(({ entry, date }) => {
                  const isOpen = open.has(entry.id);
                  const gap = gapBetween(previousSeq, entry.seq);
                  previousSeq = entry.seq;
                  const panelId = `${uid}-${entry.id}`;
                  const cell = cn("border-line px-3 text-left align-middle", h, isOpen ? "border-b-0" : "border-b group-last/day:group-last/row:border-b-0 [tbody:not(:last-child)>tr>&]:border-b");
                  return (
                    <Fragment key={entry.id}>
                      {gap && (
                        <tr>
                          <td colSpan={span} className="border-b border-line bg-warning-soft px-3 py-1.5 text-[12px] text-warning">
                            <span className="flex items-center gap-1.5">
                              <Warning size={14} className="shrink-0" />
                              <span className="min-w-0">
                                {gap.count} {gap.count === 1 ? "entry" : "entries"} missing after <span className="font-mono tabular">#{gap.after}</span>
                              </span>
                            </span>
                          </td>
                        </tr>
                      )}
                      <tr
                        data-state={isOpen ? "open" : "closed"}
                        data-outcome={entry.outcome}
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest("a,button,input,[data-audit-ignore]")) return;
                          if (window.getSelection()?.toString()) return;
                          toggle(entry.id);
                          e.currentTarget.querySelector<HTMLElement>("[aria-expanded]")?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
                        }}
                        className={cn("group/row cursor-default transition-colors duration-150", isOpen ? "bg-hover" : "hover:bg-hover")}
                      >
                        <td className={cn(cell, "px-0")}>
                          <span className="flex justify-center">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={isOpen ? panelId : undefined}
                              aria-label={`${isOpen ? "Hide" : "Show"} details: ${entry.actor.name} ${entry.action.toLowerCase()} ${entry.target.label}`}
                              onClick={(e) => toggle(entry.id, !isOpen, e.detail === 0)}
                              onKeyDown={(e) => {
                                // Right opens and Left closes, as in a tree.
                                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                                e.preventDefault();
                                toggle(entry.id, e.key === "ArrowRight", true);
                              }}
                              className={cn(
                                "group/toggle relative grid size-6 place-items-center rounded-md text-fg-3 transition-[background-color,color,scale] duration-150 hover:bg-fg/5 hover:text-fg active:scale-[0.9] aria-expanded:text-fg",
                                "after:absolute after:-inset-2.5 after:content-['']",
                                focusRing,
                                "focus-visible:outline-offset-1",
                              )}
                            >
                              <ChevronDown size={14} className="-rotate-90 transition-transform duration-150 ease-out-expo group-aria-expanded/toggle:rotate-0 motion-reduce:transition-none" />
                            </button>
                          </span>
                        </td>
                        <td className={cn(cell, "whitespace-nowrap")}>
                          <Tooltip.Root>
                            <Tooltip.Trigger
                              render={<time dateTime={date.toISOString()} />}
                              className="font-mono text-[12px] text-fg-2 tabular decoration-fg-4 decoration-dotted underline-offset-4 hover:underline"
                            >
                              {utcClock(date)}
                              <span className="sr-only">
                                {" "}
                                UTC, {day.label}
                                {hydrated ? `. Local time ${fmtLocal.format(date)}` : ""}
                              </span>
                            </Tooltip.Trigger>
                            <Tooltip.Portal>
                              <Tooltip.Positioner side="top" align="start" sideOffset={6} collisionPadding={8} className="z-(--z-tooltip)">
                                <Tooltip.Popup className={tooltip}>
                                  <span className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-0.5">
                                    <span className="text-fg-4">UTC</span>
                                    <span className="font-mono tabular text-fg">{date.toISOString().replace("T", " ").slice(0, 19)}Z</span>
                                    <span className="text-fg-4">Local</span>
                                    <span className="font-mono tabular text-fg">{fmtLocal.format(date)}</span>
                                  </span>
                                </Tooltip.Popup>
                              </Tooltip.Positioner>
                            </Tooltip.Portal>
                          </Tooltip.Root>
                        </td>
                        <td className={cn(cell, goneNarrow)}>
                          <Actor actor={entry.actor} />
                        </td>
                        <td className={cn(cell, "@max-[30rem]:py-1.5")}>
                          <span className="block truncate">
                            <span className="text-fg">{entry.action}</span>{" "}
                            {entry.target.type && <span className="text-fg-3">{entry.target.type} </span>}
                            <span className="font-mono text-[12px] text-fg-2">{entry.target.label}</span>
                          </span>
                          {/* On a narrow record the actor moves under the event instead of taking a column. */}
                          <span className="mt-0.5 hidden @max-[30rem]:block">
                            <Actor actor={entry.actor} quiet />
                          </span>
                        </td>
                        <td className={cn(cell, "whitespace-nowrap @max-[30rem]:px-0")}>
                          <span className={cn("flex items-center gap-1.5 text-[12.5px] @max-[30rem]:justify-center", outcomeTone[entry.outcome])}>
                            <OutcomeGlyph outcome={entry.outcome} />
                            <span className="@max-[30rem]:sr-only">{outcomeWord[entry.outcome]}</span>
                          </span>
                        </td>
                        <td className={cn(cell, goneMid)}>
                          <span className="block truncate font-mono text-[12px] text-fg-3">{entry.source ?? "—"}</span>
                        </td>
                        {integrity && (
                          <td className={cn(cell, "whitespace-nowrap font-mono text-[12px] tabular", goneSmall)}>
                            <span>
                              {entry.seq != null && <span className="text-fg-2">#{entry.seq}</span>}
                              {entry.hash && <span className="ml-2 text-fg-4">{entry.hash.slice(0, 8)}</span>}
                            </span>
                          </td>
                        )}
                      </tr>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <tr key="detail" className="bg-hover">
                            <td colSpan={span} className="border-b border-line p-0 group-last/day:[tr:last-child>&]:border-b-0">
                              <motion.div
                                id={panelId}
                                role="region"
                                aria-label={`Details: ${entry.actor.name} ${entry.action.toLowerCase()} ${entry.target.label}`}
                                initial={instant || reduce ? false : { height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={instant || reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: { duration: dur.indicator, ease: ease.out } }}
                                transition={{ duration: dur.reveal, ease: ease.out }}
                                className="overflow-hidden"
                              >
                                <Detail entry={entry} date={date} dayLabel={day.label} local={hydrated ? fmtLocal.format(date) : undefined} integrity={!!integrity} />
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </Fragment>
                  );
                })}
              </tbody>
            ))}

            {!loading && shown === 0 && (
              <tbody>
                <tr>
                  <td colSpan={span} className="h-32 px-4 text-center text-[13px] text-fg-3">
                    {entries.length === 0 ? (
                      empty
                    ) : (
                      <span className="flex flex-col items-center gap-2">
                        No entries match these filters
                        <button
                          type="button"
                          onClick={() => setFilter(emptyFilter)}
                          className={cn("h-7 rounded-md border border-line-2 bg-raised px-2 text-[12px] font-medium text-fg shadow-[var(--shadow)] transition-[background-color,border-color,scale] duration-150 hover:border-fg-4 hover:bg-hover active:scale-[0.97]", focusRing)}
                        >
                          Clear filters
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            )}
          </table>
        </div>

        <div className="flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line px-3 py-1.5 text-[12px] text-fg-3">
          <span role="status" aria-live="polite" className="tabular">
            {loading && entries.length === 0
              ? "Loading entries"
              : active
                ? `${shown} of ${entries.length} ${entries.length === 1 ? "entry" : "entries"}`
                : `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`}
            <span className="text-fg-4"> · read-only</span>
          </span>
          {integrity && (
            <span data-integrity={integrity.state} className="flex min-w-0 items-center gap-1.5">
              <span className={cn("flex shrink-0 items-center gap-1.5", integrity.state === "verified" ? "text-success" : "text-warning")}>
                {integrity.state === "verified" ? <CircleCheck size={14} /> : <Warning size={14} />}
                {integrity.state === "verified" ? "Chain verified" : "Gap detected"}
              </span>
              {integrity.detail && <span className="min-w-0 truncate text-fg-4">{integrity.detail}</span>}
            </span>
          )}
        </div>
      </div>
    </Tooltip.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

// Columns that give way on narrow records collapse to zero width rather than leaving the table,
// so every full-width row can span the same number of columns at any size.
const goneNarrow = "@max-[30rem]:w-0 @max-[30rem]:overflow-hidden @max-[30rem]:px-0 @max-[30rem]:*:hidden";
const goneSmall = "@max-[40rem]:w-0 @max-[40rem]:overflow-hidden @max-[40rem]:px-0 @max-[40rem]:*:hidden";
const goneMid = "@max-[54rem]:w-0 @max-[54rem]:overflow-hidden @max-[54rem]:px-0 @max-[54rem]:*:hidden";
const th = "sticky top-0 z-(--z-sticky) whitespace-nowrap border-b border-line bg-frame px-3 text-[12px] font-medium text-fg-3";
const chip = cn(
  "relative inline-flex h-7 shrink-0 select-none items-center gap-1.5 rounded-full border px-2.5 text-[12px]",
  "transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97] active:duration-75",
  "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
  focusRing,
);
const tooltip = cn(
  "origin-(--transform-origin) rounded-md border border-line-2 bg-raised px-2 py-1.5 text-[12px] leading-4 text-fg-2 shadow-pop",
  "transition-[opacity,scale] duration-150 ease-out-expo data-starting-style:scale-96 data-starting-style:opacity-0",
  "data-ending-style:opacity-0 data-ending-style:duration-100 data-instant:transition-none motion-reduce:data-starting-style:scale-100",
);

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function Actor({ actor, quiet = false }: { actor: AuditActor; quiet?: boolean }) {
  const machine = actor.kind === "system" || actor.kind === "service";
  return (
    <span data-kind={actor.kind ?? "person"} className={cn("flex min-w-0 items-center gap-1.5", quiet ? "text-[12px] text-fg-3" : "text-fg")}>
      {machine ? (
        <span aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-[3px] border border-line-2 text-fg-3">
          <Bolt size={11} />
        </span>
      ) : (
        <span aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-full bg-fg/10 text-[9px] font-medium leading-none text-fg-2">
          {initials(actor.name)}
        </span>
      )}
      <span className={cn("truncate", machine && "font-mono text-[12px]")}>{actor.name}</span>
      {machine && <span className="sr-only">({actor.kind === "system" ? "system" : "service account"})</span>}
    </span>
  );
}

/** Three shapes, so the outcome survives without color: a ticked circle, a barred circle, a triangle. */
function OutcomeGlyph({ outcome, className }: { outcome: AuditOutcome; className?: string }) {
  if (outcome === "success") return <CircleCheck size={14} className={cn("shrink-0", className)} />;
  if (outcome === "failed") return <Warning size={14} className={cn("shrink-0", className)} />;
  return (
    <svg width={14} height={14} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden focusable="false" className={cn("shrink-0", className)}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="m4 12 8-8" />
    </svg>
  );
}

function FacetMenu({ label, options, selected, onToggle }: { label: string; options: { value: string; n: number }[]; selected: string[]; onToggle: (value: string) => void }) {
  const on = selected.length > 0;
  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={options.length === 0}
        className={cn(
          chip,
          "max-w-48 data-disabled:pointer-events-none data-disabled:opacity-50",
          on ? "border-fg-3 bg-hover text-fg" : "border-line-2 text-fg-2 hover:border-fg-4 hover:text-fg data-popup-open:border-fg-4 data-popup-open:text-fg",
        )}
      >
        <span className="shrink-0">{label}</span>
        {on && <span className="min-w-0 truncate text-fg-2">{selected.length === 1 ? selected[0] : `${selected.length} selected`}</span>}
        <ChevronDown size={12} className="-mr-0.5 shrink-0 text-fg-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown)">
          <Menu.Popup
            className={cn(
              "max-h-[min(18rem,var(--available-height))] min-w-48 max-w-[min(18rem,var(--available-width))] overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
              "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out-expo data-starting-style:scale-96 data-starting-style:opacity-0",
              "data-ending-style:opacity-0 data-ending-style:duration-100 data-instant:duration-0 motion-reduce:data-starting-style:scale-100",
            )}
          >
            {options.map((o) => {
              const checked = selected.includes(o.value);
              return (
                <Menu.CheckboxItem
                  key={o.value}
                  checked={checked}
                  closeOnClick={false}
                  onCheckedChange={() => onToggle(o.value)}
                  className="flex h-8 cursor-default select-none items-center gap-2.5 rounded-lg px-2 text-[13px] outline-none transition-colors duration-100 data-highlighted:bg-hover"
                >
                  <span className={cn("grid size-3.5 shrink-0 place-items-center rounded-[3px] border transition-[background-color,border-color] duration-150", checked ? "border-fg bg-fg text-frame" : "border-fg-4 bg-raised")}>
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-full">
                      <path
                        d="M3.75 8.25 6.75 11.25 12.25 4.75"
                        stroke="currentColor"
                        strokeWidth={1.9}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        pathLength={1}
                        strokeDasharray={1}
                        strokeDashoffset={checked ? 0 : 1}
                        className="transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none"
                      />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1 truncate">{o.value}</span>
                  <span className="text-[12px] text-fg-4 tabular">{o.n}</span>
                </Menu.CheckboxItem>
              );
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function Detail({ entry, date, dayLabel, local, integrity }: { entry: AuditEntry; date: Date; dayLabel: string; local?: string; integrity: boolean }) {
  const meta: [string, React.ReactNode][] = [
    ["Time (UTC)", `${dayLabel}, ${utcClock(date)}`],
    ...(local ? ([["Local time", local]] as [string, React.ReactNode][]) : []),
    ["Actor", entry.actor.id ? `${entry.actor.name} · ${entry.actor.id}` : entry.actor.name],
    ...(entry.source ? ([["Source", entry.source]] as [string, React.ReactNode][]) : []),
    ...Object.entries(entry.request ?? {}),
    ...(integrity && entry.seq != null ? ([["Sequence", `#${entry.seq}`]] as [string, React.ReactNode][]) : []),
    ...(integrity && entry.hash ? ([["Hash", entry.hash]] as [string, React.ReactNode][]) : []),
  ];
  return (
    <div className="flex flex-col gap-3 pb-3 pl-9 pr-3 pt-1 @max-[30rem]:pl-3">
      {entry.reason && (
        <p className={cn("flex items-start gap-1.5 text-[12.5px] leading-[18px]", outcomeTone[entry.outcome])}>
          <OutcomeGlyph outcome={entry.outcome} className="mt-0.5" />
          <span className="min-w-0 text-pretty">
            {outcomeWord[entry.outcome]}: {entry.reason}
          </span>
        </p>
      )}
      <div className="grid gap-x-8 gap-y-3 @min-[40rem]:grid-cols-2">
        {entry.changes?.length ? (
          <table className="w-full table-fixed self-start border-separate border-spacing-0 text-[12px]">
            <caption className="pb-1.5 text-left font-mono text-2xs uppercase tracking-[0.08em] text-fg-3">
              {entry.changes.length} {entry.changes.length === 1 ? "field" : "fields"} changed
            </caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Before</th>
                <th scope="col">After</th>
              </tr>
            </thead>
            <tbody>
              {entry.changes.map((c) => (
                <tr key={c.field}>
                  <th scope="row" className="w-[30%] border-t border-line py-1.5 pr-3 text-left align-top font-normal text-fg-3">
                    {c.field}
                  </th>
                  <td className="border-t border-line py-1.5 pr-2 align-top font-mono text-fg-3">
                    {c.before == null || c.before === "" ? <span className="text-fg-4">empty</span> : <span className="break-words line-through decoration-fg-4">{c.before}</span>}
                  </td>
                  <td className="border-t border-line py-1.5 align-top font-mono text-fg">
                    <span className="flex gap-1.5">
                      <span aria-hidden className="shrink-0 text-fg-4">
                        →
                      </span>
                      {c.after == null || c.after === "" ? <span className="text-fg-4">empty</span> : <span className="min-w-0 break-words">{c.after}</span>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        <div className="min-w-0">
          <h4 className="pb-1.5 font-mono text-2xs font-normal uppercase tracking-[0.08em] text-fg-3">Request</h4>
          <dl className="grid grid-cols-[minmax(0,34%)_minmax(0,1fr)] text-[12px]">
            {meta.map(([k, v]) => (
              <Fragment key={k}>
                <dt className="border-t border-line py-1.5 pr-3 text-fg-3">{k}</dt>
                <dd className="[overflow-wrap:anywhere] border-t border-line py-1.5 font-mono text-fg-2">{v}</dd>
              </Fragment>
            ))}
          </dl>
        </div>
      </div>
      <div className="flex justify-end">
        <CopyButton value={() => auditEntryToJSON(entry)} size="sm" label="Copy as JSON" copiedLabel="JSON copied" failedLabel="Couldn’t copy" />
      </div>
    </div>
  );
}
