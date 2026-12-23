"use client";
import { Menu } from "@base-ui/react/menu";
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ArrowUp, Clock } from "@/lib/icons";
import NumberFlow from "@/lib/number";

export type AlarmSeverity = "critical" | "caution" | "advisory";
export type AlarmState = "unacked" | "acked" | "cleared" | "shelved";

export type Alarm = {
  id: string;
  severity: AlarmSeverity;
  /** When it was raised, in epoch milliseconds. */
  raisedAt: number;
  /** The tag or unit that raised it: "PT-4412". */
  source: string;
  message: string;
  state: AlarmState;
  /** When a shelved alarm comes back, in epoch milliseconds. */
  shelvedUntil?: number;
};

/** Highest priority first. */
export const alarmSeverities: AlarmSeverity[] = ["critical", "caution", "advisory"];
export const alarmSeverityLabels: Record<AlarmSeverity, string> = { critical: "Critical", caution: "Caution", advisory: "Advisory" };
export const alarmStateLabels: Record<AlarmState, string> = { unacked: "Unacknowledged", acked: "Acknowledged", cleared: "Cleared", shelved: "Shelved" };

const tones: Record<AlarmSeverity, string> = { critical: "text-danger", caution: "text-warning", advisory: "text-info" };
const washes: Record<AlarmSeverity, string> = { critical: "var(--danger-soft)", caution: "var(--warning-soft)", advisory: "var(--info-soft)" };

/* -------------------------------------------------------------------------------------------------
 * State: a reducer and a hook around it
 * -----------------------------------------------------------------------------------------------*/

export type AlarmAction =
  | { type: "raise"; alarm: Alarm }
  | { type: "acknowledge"; id: string }
  | { type: "acknowledgeAll" }
  | { type: "shelve"; id: string; until: number }
  | { type: "unshelve"; id: string }
  | { type: "clear"; id: string }
  | { type: "remove"; id: string }
  | { type: "expire"; now: number };

const patch = (alarms: Alarm[], id: string, next: (a: Alarm) => Alarm) => alarms.map((a) => (a.id === id ? next(a) : a));

export function alarmsReducer(alarms: Alarm[], action: AlarmAction): Alarm[] {
  switch (action.type) {
    case "raise":
      // Raising an id that is already listed replaces it: the condition came back.
      return [action.alarm, ...alarms.filter((a) => a.id !== action.alarm.id)];
    case "acknowledge":
      return patch(alarms, action.id, (a) => (a.state === "unacked" ? { ...a, state: "acked" } : a));
    case "acknowledgeAll":
      return alarms.some((a) => a.state === "unacked") ? alarms.map((a) => (a.state === "unacked" ? { ...a, state: "acked" } : a)) : alarms;
    case "shelve":
      return patch(alarms, action.id, (a) => ({ ...a, state: "shelved", shelvedUntil: action.until }));
    case "unshelve":
      // A shelved alarm comes back unacknowledged: someone has to look at it again.
      return patch(alarms, action.id, (a) => (a.state === "shelved" ? { ...a, state: "unacked", shelvedUntil: undefined } : a));
    case "clear":
      return patch(alarms, action.id, (a) => ({ ...a, state: "cleared", shelvedUntil: undefined }));
    case "remove":
      return alarms.filter((a) => a.id !== action.id);
    case "expire": {
      const due = alarms.some((a) => a.state === "shelved" && a.shelvedUntil != null && a.shelvedUntil <= action.now);
      if (!due) return alarms;
      return alarms.map((a) => (a.state === "shelved" && a.shelvedUntil != null && a.shelvedUntil <= action.now ? { ...a, state: "unacked", shelvedUntil: undefined } : a));
    }
  }
}

const stateRank: Record<AlarmState, number> = { unacked: 0, acked: 0, cleared: 1, shelved: 2 };
const severityRank: Record<AlarmSeverity, number> = { critical: 0, caution: 1, advisory: 2 };

/** Standing alarms before cleared before shelved; then by priority; then newest first. */
export function sortAlarms(alarms: Alarm[], by: "priority" | "time" = "priority") {
  return [...alarms].sort(
    (a, b) =>
      stateRank[a.state] - stateRank[b.state] ||
      (by === "priority" ? severityRank[a.severity] - severityRank[b.severity] : 0) ||
      b.raisedAt - a.raisedAt,
  );
}

/** Standing (not cleared, not shelved) alarms by severity, and how many still need acknowledging. */
export function countAlarms(alarms: Alarm[]) {
  const counts = { critical: 0, caution: 0, advisory: 0, unacked: 0 };
  for (const a of alarms) {
    if (a.state === "unacked") counts.unacked++;
    if (a.state === "unacked" || a.state === "acked") counts[a.severity]++;
  }
  return counts;
}

/** The alarm set and its transitions. Shelved alarms return on their own when their time is up. */
export function useAlarms(initial: Alarm[] = [], { getNow = Date.now }: { getNow?: () => number } = {}) {
  const [alarms, dispatch] = useReducer(alarmsReducer, initial);

  const nextExpiry = useMemo(() => {
    let next: number | null = null;
    for (const a of alarms) if (a.state === "shelved" && a.shelvedUntil != null && (next == null || a.shelvedUntil < next)) next = a.shelvedUntil;
    return next;
  }, [alarms]);

  useEffect(() => {
    if (nextExpiry == null) return;
    const wait = Math.min(2 ** 31 - 1, Math.max(0, nextExpiry - getNow()) + 50);
    const timer = window.setTimeout(() => dispatch({ type: "expire", now: Math.max(getNow(), nextExpiry) }), wait);
    return () => window.clearTimeout(timer);
  }, [nextExpiry, getNow]);

  const actions = useMemo(
    () => ({
      raise: (alarm: Alarm) => dispatch({ type: "raise", alarm }),
      acknowledge: (id: string) => dispatch({ type: "acknowledge", id }),
      acknowledgeAll: () => dispatch({ type: "acknowledgeAll" }),
      shelve: (id: string, minutes: number) => dispatch({ type: "shelve", id, until: getNow() + minutes * 60_000 }),
      unshelve: (id: string) => dispatch({ type: "unshelve", id }),
      clear: (id: string) => dispatch({ type: "clear", id }),
      remove: (id: string) => dispatch({ type: "remove", id }),
    }),
    [getNow],
  );

  return { alarms, counts: useMemo(() => countAlarms(alarms), [alarms]), dispatch, ...actions };
}

/* -------------------------------------------------------------------------------------------------
 * Time
 * -----------------------------------------------------------------------------------------------*/

const zulu = (t: number, seconds = true) => `${new Date(t).toISOString().slice(11, seconds ? 19 : 16)}Z`;

function ago(from: number, now: number) {
  const m = Math.max(0, Math.floor((now - from) / 60_000));
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${String(m % 60).padStart(2, "0")}m`;
  return `${Math.floor(h / 24)}d`;
}
const agoWords = (from: number, now: number) => {
  const m = Math.max(0, Math.floor((now - from) / 60_000));
  if (m < 1) return "less than a minute ago";
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} hour${h === 1 ? "" : "s"} ago` : `${Math.floor(h / 24)} day${h < 48 ? "" : "s"} ago`;
};

export const formatShelve = (minutes: number) =>
  minutes < 60 ? `${minutes} minutes` : minutes % 60 === 0 ? `${minutes / 60} hour${minutes === 60 ? "" : "s"}` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

// A shared clock that ticks four times a minute. The server renders no relative times, so nothing mismatches.
const TICK = 15_000;
const subscribeClock = (notify: () => void) => {
  const timer = window.setInterval(notify, TICK);
  return () => window.clearInterval(timer);
};
const readClock = () => Math.floor(Date.now() / TICK) * TICK;
const readServerClock = () => 0;

/* -------------------------------------------------------------------------------------------------
 * List
 * -----------------------------------------------------------------------------------------------*/

const ROW = "[data-alarm-row]";

function firstVisible(el: HTMLElement) {
  const box = el.getBoundingClientRect();
  for (const row of el.querySelectorAll<HTMLElement>(ROW)) {
    const r = row.getBoundingClientRect();
    if (r.bottom > box.top + 1) return { id: row.dataset.alarmId ?? "", top: r.top - box.top };
  }
  return null;
}

export type AlarmListProps = Omit<React.ComponentProps<"div">, "children"> & {
  alarms: Alarm[];
  /** Heading and accessible name. */
  label?: string;
  onAcknowledge?: (id: string) => void;
  /** Called with the ids that were unacknowledged. */
  onAcknowledgeAll?: (ids: string[]) => void;
  /** Leave out to remove shelving from the rows. */
  onShelve?: (id: string, minutes: number) => void;
  onUnshelve?: (id: string) => void;
  /** Choices in the shelve menu, in minutes. */
  shelveDurations?: number[];
  /** priority: by severity then newest. time: newest first. Cleared and shelved always sink. */
  sort?: "priority" | "time";
  /** Unacknowledged markers pulse slowly. Off by default; never under reduced motion. */
  blink?: boolean;
  /** The current time in epoch ms, for a simulated or server clock. Defaults to the device clock. */
  now?: number;
  /** Height the rows scroll within. */
  maxHeight?: number | string;
  /** Show the keyboard shortcuts under the list. */
  hints?: boolean;
};

export function AlarmList({
  alarms,
  label = "Alarms",
  onAcknowledge,
  onAcknowledgeAll,
  onShelve,
  onUnshelve,
  shelveDurations = [15, 60, 480],
  sort = "priority",
  blink = false,
  now: nowProp,
  maxHeight = 360,
  hints = true,
  className,
  ...rest
}: AlarmListProps) {
  const clock = useSyncExternalStore(subscribeClock, readClock, readServerClock);
  const now = nowProp ?? (clock || null);
  const sorted = useMemo(() => sortAlarms(alarms, sort), [alarms, sort]);
  const counts = useMemo(() => countAlarms(alarms), [alarms]);

  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = sorted.some((a) => a.id === activeId) ? activeId : (sorted[0]?.id ?? null);

  // Arrivals are worked out while rendering: which ids are new since the last render, what to
  // announce, and whether they landed above a reader who has scrolled away from the top.
  const [initial] = useState(() => new Set(alarms.map((a) => a.id)));
  const [known, setKnown] = useState(initial);
  const [scrolled, setScrolled] = useState(false);
  const [unseen, setUnseen] = useState<string[]>([]);
  const [spoken, setSpoken] = useState({ polite: "", assertive: "" });
  const arrived = alarms.filter((a) => !known.has(a.id));
  const ids = new Set(alarms.map((a) => a.id));
  if (arrived.length || known.size !== ids.size) {
    setKnown(ids);
    if (arrived.length) {
      if (scrolled) setUnseen((ids) => [...ids, ...arrived.map((a) => a.id)]);
      const say = (list: Alarm[]) => list.map((a) => `${alarmSeverityLabels[a.severity]} alarm, ${a.source}, ${a.message}`).join(". ");
      setSpoken({
        assertive: say(arrived.filter((a) => a.severity === "critical")),
        polite: say(arrived.filter((a) => a.severity !== "critical")),
      });
    }
  }
  const pending = unseen.filter((id) => alarms.some((a) => a.id === id)).length;

  // New rows must not push what the operator is reading. The browser's own scroll anchoring is
  // switched off and done here, so it behaves the same everywhere: remember the first visible row,
  // and after rows arrive put it back where it was.
  const anchor = useRef<{ id: string; top: number } | null>(null);
  const prevIds = useRef(initial);
  useLayoutEffect(() => {
    const el = scroller.current;
    const was = prevIds.current;
    const added = sorted.some((a) => !was.has(a.id));
    prevIds.current = new Set(sorted.map((a) => a.id));
    const a = anchor.current;
    if (el && a && added && el.scrollTop > 0) {
      const row = el.querySelector<HTMLElement>(`${ROW}[data-alarm-id="${CSS.escape(a.id)}"]`);
      if (row) el.scrollTop += row.getBoundingClientRect().top - el.getBoundingClientRect().top - a.top;
    }
    anchor.current = el ? firstVisible(el) : null;
  }, [sorted]);

  // An opt-in blink is still wasted work off screen.
  useEffect(() => {
    const el = root.current;
    if (!el || !blink) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [blink]);

  const focusRow = (id: string | null | undefined) => {
    if (id == null) return;
    scroller.current?.querySelector<HTMLElement>(`${ROW}[data-alarm-id="${CSS.escape(id)}"]`)?.focus();
  };
  // Shelving sends the row to the bottom of the list. Focus stays where the operator was working.
  const neighbour = (id: string) => {
    const i = sorted.findIndex((a) => a.id === id);
    return sorted[i + 1]?.id ?? sorted[i - 1]?.id ?? null;
  };
  const shelve = (id: string, minutes: number) => {
    const next = neighbour(id) ?? id;
    onShelve?.(id, minutes);
    requestAnimationFrame(() => focusRow(next));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Menus are portaled but their events still bubble here through React; only keys from a row count.
    const target = e.target as HTMLElement;
    if (!scroller.current?.contains(target) || e.ctrlKey || e.metaKey || e.altKey) return;
    const row = target.closest<HTMLElement>(ROW);
    if (!row) return;
    const id = row.dataset.alarmId ?? "";
    const i = sorted.findIndex((a) => a.id === id);
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;

    if (key === "ArrowDown") focusRow(sorted[Math.min(sorted.length - 1, i + 1)]?.id);
    else if (key === "ArrowUp") focusRow(sorted[Math.max(0, i - 1)]?.id);
    else if (key === "Home") focusRow(sorted[0]?.id);
    else if (key === "End") focusRow(sorted[sorted.length - 1]?.id);
    else if (key === "a" && !e.shiftKey) {
      if (sorted[i]?.state !== "unacked" || !onAcknowledge) return;
      onAcknowledge(id);
      // The Ack button is about to leave; keep focus on its row.
      if (target !== row) row.focus();
    } else if (key === "s" && !e.shiftKey) {
      const trigger = row.querySelector<HTMLElement>("[data-alarm-shelve]");
      if (!trigger) return;
      trigger.click();
    } else return;
    e.preventDefault();
  };

  const unackedIds = sorted.filter((a) => a.state === "unacked").map((a) => a.id);

  return (
    <div
      ref={root}
      data-slot="alarm-list"
      data-blink={blink || undefined}
      className={cn("group/alarms @container flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-raised shadow-[var(--shadow)]", className)}
      {...rest}
    >
      <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line px-3 py-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[13px] font-medium tracking-[-0.01em] text-fg">{label}</h3>
          <p className="truncate font-mono text-2xs uppercase tracking-[0.08em] text-fg-4">
            <NumberFlow value={counts.unacked} /> unacknowledged
          </p>
        </div>
        {/* In a narrow panel the counts take their own line under the title, so the title is never squeezed. */}
        <ul aria-label="Standing alarms by severity" className="order-last flex w-full shrink-0 items-center gap-2.5 font-mono text-[12px] text-fg tabular @md:order-none @md:w-auto">
          {alarmSeverities.map((s) => (
            <li key={s} className={cn("inline-flex items-center gap-1", counts[s] === 0 && "text-fg-4")}>
              <SeverityShape severity={s} className={counts[s] === 0 ? "text-fg-4" : tones[s]} />
              <NumberFlow value={counts[s]} />
              <span className="sr-only">{alarmSeverityLabels[s].toLowerCase()}</span>
            </li>
          ))}
        </ul>
        {onAcknowledgeAll && (
          <button
            type="button"
            disabled={unackedIds.length === 0}
            onClick={() => onAcknowledgeAll(unackedIds)}
            className="h-7 shrink-0 rounded-md border border-line-2 bg-raised px-2.5 text-[12px] font-medium text-fg shadow-[var(--shadow)] outline-none transition-[background-color,border-color,opacity,scale] duration-150 hover:border-fg-4 hover:bg-hover focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 pointer-coarse:h-9"
          >
            Acknowledge all
          </button>
        )}
      </div>

      <div className="relative min-h-0">
        <div
          ref={scroller}
          role="list"
          aria-label={label}
          onKeyDown={onKeyDown}
          onScroll={(e) => {
            const away = e.currentTarget.scrollTop > 8;
            setScrolled(away);
            if (!away) setUnseen((ids) => (ids.length ? [] : ids));
            anchor.current = firstVisible(e.currentTarget);
          }}
          className="overflow-y-auto overscroll-contain [overflow-anchor:none]"
          style={{ maxHeight }}
        >
          {sorted.length === 0 ? (
            <div role="listitem" className="flex flex-col items-center gap-1 px-4 py-10 text-center">
              <p className="text-[13px] font-medium text-fg-2">No standing alarms</p>
              <p className="text-[12px] text-fg-3">New alarms appear here as they are raised.</p>
            </div>
          ) : (
            sorted.map((a) => (
              <AlarmRow
                key={a.id}
                alarm={a}
                now={now}
                tabbable={a.id === active}
                entering={!initial.has(a.id)}
                blink={blink}
                shelveDurations={shelveDurations}
                onAcknowledge={onAcknowledge}
                onShelve={onShelve ? shelve : undefined}
                onUnshelve={onUnshelve}
                onFocus={() => setActiveId(a.id)}
              />
            ))
          )}
        </div>

        {pending > 0 && scrolled && (
          <button
            type="button"
            onClick={() => {
              const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              scroller.current?.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
              setUnseen([]);
            }}
            className="absolute left-1/2 top-2 inline-flex h-6 -translate-x-1/2 items-center gap-1 rounded-full bg-fg pl-1.5 pr-2.5 text-[11.5px] font-medium text-frame shadow-pop outline-none transition-[opacity,translate,scale] duration-150 ease-out-expo hover:bg-fg/90 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 active:scale-[0.97] starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0 pointer-coarse:h-8"
          >
            <ArrowUp size={12} />
            <span className="tabular">{pending}</span> new
          </button>
        )}
      </div>

      {hints && sorted.length > 0 && (
        <p aria-hidden className="flex items-center gap-3 border-t border-line px-3 py-1.5 text-[11px] text-fg-4 pointer-coarse:hidden">
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> Move
          </span>
          {onAcknowledge && (
            <span>
              <Kbd>A</Kbd> Acknowledge
            </span>
          )}
          {onShelve && (
            <span>
              <Kbd>S</Kbd> Shelve
            </span>
          )}
        </p>
      )}

      {/* Critical arrivals interrupt; everything else waits its turn. */}
      <span role="alert" aria-live="assertive" className="sr-only">
        {spoken.assertive}
      </span>
      <span role="status" aria-live="polite" className="sr-only">
        {spoken.polite}
      </span>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-grid h-4 min-w-4 place-items-center rounded-sm border border-line-2 px-1 font-mono text-[10px] text-fg-3">{children}</kbd>;
}

/* -------------------------------------------------------------------------------------------------
 * Row
 * -----------------------------------------------------------------------------------------------*/

export type AlarmRowProps = Omit<React.ComponentProps<"div">, "children"> & {
  alarm: Alarm;
  /** Epoch ms for the relative time. null hides it (the server render). */
  now?: number | null;
  /** The one row in the tab order; the list moves it with the arrow keys. */
  tabbable?: boolean;
  /** Arrived after the list was first shown: washes once in its tone. */
  entering?: boolean;
  blink?: boolean;
  shelveDurations?: number[];
  onAcknowledge?: (id: string) => void;
  onShelve?: (id: string, minutes: number) => void;
  onUnshelve?: (id: string) => void;
};

const smallButton =
  "outline-none transition-[background-color,border-color,color,scale] duration-100 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3 active:scale-[0.96]";

export function AlarmRow({
  alarm,
  now = null,
  tabbable = true,
  entering = false,
  blink = false,
  shelveDurations = [15, 60, 480],
  onAcknowledge,
  onShelve,
  onUnshelve,
  className,
  ...rest
}: AlarmRowProps) {
  const el = useRef<HTMLDivElement>(null);
  const { id, severity, state, source, message, raisedAt, shelvedUntil } = alarm;
  // Only an acknowledgement made while watching draws its tick; rows that load acknowledged are already settled.
  const [loadedAs] = useState(state);
  const shelving = useRef(false);
  const standing = state === "unacked" || state === "acked";
  const word = alarmSeverityLabels[severity];

  useEffect(() => {
    if (!entering) return;
    const anim = el.current?.animate([{ backgroundColor: washes[severity] }, { backgroundColor: washes[severity], offset: 0.4 }, { backgroundColor: "transparent" }], {
      duration: 1800,
      easing: "ease-out",
    });
    return () => anim?.cancel();
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sentence = [
    `${word}, ${alarmStateLabels[state].toLowerCase()}`,
    source,
    message,
    `raised ${zulu(raisedAt)}${now ? `, ${agoWords(raisedAt, now)}` : ""}`,
    state === "shelved" && shelvedUntil ? `shelved until ${zulu(shelvedUntil, false)}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      ref={el}
      role="listitem"
      tabIndex={tabbable ? 0 : -1}
      aria-label={sentence}
      data-alarm-row=""
      data-alarm-id={id}
      data-state={state}
      data-severity={severity}
      className={cn(
        "group/row relative grid items-center gap-x-2.5 gap-y-0.5 border-b border-line py-1.5 pl-3.5 pr-2 last:border-b-0",
        // Three shapes by container width: stacked on a phone, two lines in a panel, one line in a wide table.
        "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'sev_src_act'_'msg_msg_act'_'time_time_act']",
        "@md:grid-cols-[auto_auto_minmax(0,1fr)_auto] @md:[grid-template-areas:'sev_src_time_act'_'msg_msg_msg_act']",
        "@2xl:grid-cols-[5.5rem_9rem_6rem_minmax(0,1fr)_auto] @2xl:[grid-template-areas:'sev_time_src_msg_act'] @2xl:py-1",
        "outline-none transition-colors duration-150 focus-visible:bg-hover focus-visible:outline-solid focus-visible:-outline-offset-1 focus-visible:outline-1 focus-visible:outline-fg-3",
        className,
      )}
      {...rest}
    >
      {/* The steady marker of an alarm nobody has acknowledged yet. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 w-[3px] bg-current transition-opacity duration-150",
          tones[severity],
          state === "unacked" ? "opacity-100" : "opacity-0",
          blink && state === "unacked" && "motion-safe:animate-pulse-soft group-data-offscreen/alarms:[animation-play-state:paused]",
        )}
      />

      <span className={cn("flex items-center gap-1.5 text-[12px] [grid-area:sev]", standing ? tones[severity] : "text-fg-4", state === "unacked" && "font-medium")}>
        <SeverityShape severity={severity} />
        {word}
      </span>

      <span className={cn("justify-self-start truncate rounded-sm border border-line px-1 font-mono text-[11px] leading-4 [grid-area:src]", standing ? "text-fg-2" : "text-fg-4")}>{source}</span>

      <span className="truncate font-mono text-[11px] text-fg-3 tabular [grid-area:time]">
        <time dateTime={new Date(raisedAt).toISOString()}>{zulu(raisedAt)}</time>
        <span className="text-fg-4">
          {state === "shelved" && shelvedUntil ? ` · until ${zulu(shelvedUntil, false)}` : now ? ` · ${ago(raisedAt, now)}` : ""}
        </span>
      </span>

      <span
        className={cn(
          "min-w-0 text-[12.5px] leading-[1.35] transition-colors duration-150 [grid-area:msg] @2xl:truncate",
          state === "unacked" ? "font-medium text-fg" : state === "acked" ? "text-fg-2" : "text-fg-3",
        )}
      >
        {message}
      </span>

      <span className="flex items-center gap-1 [grid-area:act]">
        {/* One fixed slot for the button and every label that replaces it, so the row never reflows. */}
        <span className="grid h-6 w-[4.25rem] items-center text-[11.5px] pointer-coarse:h-9">
          {state === "unacked" && onAcknowledge ? (
            <button
              type="button"
              tabIndex={tabbable ? 0 : -1}
              aria-label={`Acknowledge ${source}`}
              aria-keyshortcuts="A"
              onClick={() => {
                onAcknowledge(id);
                el.current?.focus({ preventScroll: true });
              }}
              className={cn(smallButton, "h-full rounded-md border border-line-2 bg-raised font-medium text-fg shadow-[var(--shadow)] hover:border-fg-4 hover:bg-hover")}
            >
              Ack
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 pl-1.5 text-fg-3">
              {state === "acked" && (
                <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path
                    d="M2.5 6.5 5 9l4.5-5.5"
                    pathLength={1}
                    className={cn(
                      "[stroke-dasharray:1] [stroke-dashoffset:0]",
                      loadedAs !== "acked" && "transition-[stroke-dashoffset] duration-200 ease-out starting:[stroke-dashoffset:1] motion-reduce:transition-none",
                    )}
                  />
                </svg>
              )}
              {state === "unacked" ? "Unacked" : state === "acked" ? "Acked" : alarmStateLabels[state]}
            </span>
          )}
        </span>

        {state === "shelved"
          ? onUnshelve && (
              <button
                type="button"
                tabIndex={tabbable ? 0 : -1}
                aria-label={`Unshelve ${source}`}
                onClick={() => onUnshelve(id)}
                className={cn(smallButton, iconButton, "bg-hover text-fg")}
              >
                <ShelfIcon off />
              </button>
            )
          : onShelve &&
            state !== "cleared" && (
              <Menu.Root
                onOpenChange={(open) => {
                  if (open) shelving.current = false;
                }}
              >
                <Menu.Trigger
                  data-alarm-shelve=""
                  tabIndex={tabbable ? 0 : -1}
                  aria-label={`Shelve ${source}`}
                  aria-keyshortcuts="S"
                  className={cn(smallButton, iconButton, "text-fg-3 hover:bg-hover hover:text-fg data-popup-open:bg-hover data-popup-open:text-fg")}
                >
                  <ShelfIcon />
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner side="bottom" align="end" sideOffset={4} collisionPadding={8} className="z-(--z-dropdown)">
                    <Menu.Popup
                      // Shelving moves the row away, so focus does not go back to its trigger: the list
                      // hands it to the next row. Dismissing the menu returns to the trigger as usual.
                      finalFocus={() => !shelving.current}
                      className={cn(
                        "min-w-36 rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                        "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out-expo",
                        "data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-100",
                        "data-instant:transition-none motion-reduce:data-starting-style:scale-100",
                      )}
                    >
                      <Menu.Group>
                        <Menu.GroupLabel className="px-2 pb-1 pt-1.5 font-mono text-2xs uppercase tracking-[0.08em] text-fg-4">Shelve for</Menu.GroupLabel>
                        {shelveDurations.map((minutes) => (
                          <Menu.Item
                            key={minutes}
                            onClick={() => {
                              shelving.current = true;
                              onShelve(id, minutes);
                              // Used on its own, outside a list, the row keeps the focus itself.
                              requestAnimationFrame(() => {
                                if (el.current && !el.current.closest("[data-slot=alarm-list]")) el.current.focus();
                              });
                            }}
                            className="flex h-8 cursor-default select-none items-center gap-2 rounded-lg px-2 text-[13px] text-fg outline-none transition-colors duration-75 data-highlighted:bg-fg/[0.06] pointer-coarse:h-10"
                          >
                            <Clock size={14} className="shrink-0 text-fg-3" />
                            {formatShelve(minutes)}
                          </Menu.Item>
                        ))}
                      </Menu.Group>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            )}
        {/* Keeps the action column the same width on rows with nothing to shelve. */}
        {(state === "cleared" || (state === "shelved" ? !onUnshelve : !onShelve)) && (onShelve || onUnshelve) && <span aria-hidden className="size-6 pointer-coarse:size-9" />}
      </span>
    </div>
  );
}

const iconButton = "relative grid size-6 shrink-0 place-items-center rounded-md pointer-coarse:size-9";

// A bell with a bar under it: the alarm set down on a shelf. Struck through when pressing it brings the alarm back.
function ShelfIcon({ off = false }: { off?: boolean }) {
  return (
    <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8.5V6a3 3 0 0 1 6 0v2.5" />
      <path d="M3 8.5h8" />
      <path d="M2 11.5h10" />
      {off && <path d="m2.5 2.5 9 9" />}
    </svg>
  );
}

/** Square critical, triangle caution, diamond advisory: the severity never rests on color. */
export function SeverityShape({ severity, size = 10, className }: { severity: AlarmSeverity; size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 10 10" className={cn("shrink-0", className)}>
      {severity === "critical" && <rect x="1.2" y="1.2" width="7.6" height="7.6" rx="0.8" fill="currentColor" />}
      {severity === "caution" && <path d="M5 1 9.4 8.8H.6Z" fill="currentColor" />}
      {severity === "advisory" && <path d="M5 .5 9.5 5 5 9.5.5 5Z" fill="currentColor" />}
    </svg>
  );
}
